/* Authentication is verified by Supabase Auth and a server-side administrator registry. */
(() => {
  'use strict';
  const client=window.AIWITH_SUPABASE?.getClient();
  const root=document.documentElement;
  root.style.visibility='hidden';
  sessionStorage.removeItem('aiwith_admin_access');
  const gate=async()=>{
    if(window.top!==window.self)return false;
    if(!client)throw Error('인증 서비스에 연결하지 못했습니다. 새로고침해 주세요.');
    if(await window.AIWITH_SUPABASE.getAdminUser())return true;
    return new Promise(resolve=>{
      const overlay=document.createElement('div');overlay.className='aiwith-password-backdrop';
      overlay.innerHTML='<section class="aiwith-password-dialog" role="dialog" aria-modal="true" aria-labelledby="secureAdminTitle"><p class="kicker">AI위드스쿨 ADMIN</p><h2 id="secureAdminTitle">관리자 계정 로그인</h2><p>등록된 Supabase 관리자 이메일 계정으로 로그인하세요. 기존 공용 비밀번호는 사용하지 않습니다.</p><form><label for="secureAdminEmail">이메일</label><input id="secureAdminEmail" name="email" type="email" autocomplete="username" required><label for="secureAdminPassword">비밀번호</label><input id="secureAdminPassword" name="password" type="password" autocomplete="current-password" required><p role="status" data-auth-message></p><div><button type="button" data-auth-cancel>취소</button><button class="primary" type="submit">로그인</button></div></form></section>';
      const form=overlay.querySelector('form'),message=overlay.querySelector('[data-auth-message]'),submit=form.querySelector('[type="submit"]');
      overlay.querySelector('[data-auth-cancel]').addEventListener('click',()=>{overlay.remove();resolve(false)});
      form.addEventListener('submit',async event=>{
        event.preventDefault();submit.disabled=true;message.textContent='인증과 관리자 권한을 확인하고 있습니다.';
        try{
          const {error}=await client.auth.signInWithPassword({email:form.elements.email.value.trim(),password:form.elements.password.value});
          form.elements.password.value='';
          if(error||!await window.AIWITH_SUPABASE.getAdminUser())throw Error('로그인 정보 또는 관리자 권한을 확인해 주세요.');
          overlay.remove();resolve(true);
        }catch{await client.auth.signOut({scope:'local'});message.textContent='로그인 정보 또는 관리자 권한을 확인해 주세요.'}
        finally{form.elements.password.value='';submit.disabled=false}
      });
      document.body.appendChild(overlay);form.elements.email.focus();
    });
  };
  const wirePasswordChange=()=>{
    const form=document.getElementById('secureAdminChangePassword');
    const fields=document.getElementById('secureAdminChangeInputs');
    const verification=document.getElementById('secureAdminVerification');
    const send=document.getElementById('secureAdminSendCode');
    const status=document.getElementById('secureAdminPasswordStatus');
    if(!form||!fields||!verification||!send||!status)return;
    const {currentPassword,newPassword,repeatPassword,verificationCode}=form.elements;
    let busy=false;
    const note=text=>{status.textContent=text};
    const lock=on=>{busy=on;fields.disabled=on};
    const clearPasswords=()=>{currentPassword.value='';newPassword.value='';repeatPassword.value=''};
    const showVerification=()=>{verification.hidden=false;verificationCode.required=true};
    fields.disabled=false;
    const open=document.getElementById('secureAdminOpenPassword');
    const panel=document.getElementById('admin-password');
    const heading=document.getElementById('admin-password-title');
    if(open&&panel&&heading){
      const openPassword=()=>{
        document.querySelectorAll('.admin-view').forEach(view=>view.classList.toggle('active',view===panel));
        document.querySelectorAll('[data-admin-tab]').forEach(button=>button.classList.toggle('active',button.dataset.adminTab==='password'));
        panel.scrollIntoView({block:'start'});
        heading.focus({preventScroll:true});
      };
      open.disabled=false;
      open.addEventListener('click',openPassword);
      if(window.location.hash==='#admin-password')openPassword();
    }
    send.addEventListener('click',async()=>{
      if(busy||verification.hidden)return;
      lock(true);note('관리자 계정을 확인하는 중입니다.');
      try{
        if(!await window.AIWITH_SUPABASE.getAdminUser()){note('관리자 계정으로 다시 로그인해 주세요.');return}
        const {error}=await client.auth.reauthenticate();
        if(error){note('확인 코드를 보내지 못했습니다. 잠시 후 다시 시도해 주세요.');return}
        verificationCode.value='';
        note('관리자 이메일로 확인 코드를 보냈습니다.');
      }catch{note('인증 서비스에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.')}
      finally{lock(false)}
      if(!verification.hidden)verificationCode.focus();
    });
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      if(busy)return;
      const current=currentPassword.value,next=newPassword.value,repeat=repeatPassword.value;
      const nonce=verificationCode.value.trim();
      if(!current){note('현재 비밀번호를 입력해 주세요.');currentPassword.focus();return}
      if([...next].length<10){note('새 비밀번호는 10자 이상이어야 합니다.');newPassword.focus();return}
      if(next!==repeat){note('새 비밀번호와 확인 값이 일치하지 않습니다.');repeatPassword.focus();return}
      if(next===current){note('현재 비밀번호와 다른 비밀번호를 입력해 주세요.');newPassword.focus();return}
      if(!verification.hidden&&!nonce){note('관리자 이메일로 받은 확인 코드를 입력해 주세요.');verificationCode.focus();return}
      lock(true);note('비밀번호를 변경하는 중입니다.');
      try{
        const user=await window.AIWITH_SUPABASE.getAdminUser();
        if(!user){note('관리자 계정으로 다시 로그인해 주세요.');return}
        const {data,error}=await client.auth.updateUser({password:next,current_password:current,...(!verification.hidden&&nonce?{nonce}:{})});
        if(error){
          if(error.code==='reauthentication_needed'||error.code==='reauthentication_not_valid'){
            showVerification();verificationCode.value='';
            note(error.code==='reauthentication_needed'?'추가 확인이 필요합니다. 이메일로 확인 코드를 받은 뒤 다시 입력해 주세요.':'확인 코드가 올바르지 않거나 만료됐습니다. 새 코드를 받아 주세요.');
            return;
          }
          if(error.code==='invalid_credentials'||error.code==='invalid_current_password'){note('현재 비밀번호를 확인해 주세요.');return}
          if(error.code==='weak_password'||error.code==='same_password'){note('인증 서비스의 비밀번호 보안 기준을 충족하는 다른 비밀번호를 입력해 주세요.');return}
          note('비밀번호 변경을 완료하지 못했습니다. 현재 비밀번호와 관리자 로그인 상태를 확인해 주세요.');
          return;
        }
        if(data?.user?.id!==user.id){note('변경 결과를 확인하지 못했습니다. 관리자 로그인 상태를 확인해 주세요.');return}
        form.reset();verification.hidden=true;verificationCode.required=false;
        note('관리자 비밀번호를 변경했습니다.');
      }catch{note('인증 서비스에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.')}
      finally{clearPasswords();lock(false)}
    });
  };
  let lastActivity=Date.now(),ready=false;
  const logout=async()=>{root.style.visibility='hidden';await client?.auth.signOut({scope:'local'});location.replace('/admin/')};
  window.AIWITH_ADMIN_READY=gate().then(allowed=>{
    if(!allowed){location.replace('/');return false}
    ready=true;root.style.visibility='visible';wirePasswordChange();
    document.getElementById('secureAdminSignOut')?.addEventListener('click',logout);
    ['pointerdown','keydown'].forEach(type=>document.addEventListener(type,()=>{lastActivity=Date.now()},{passive:true}));
    setInterval(()=>{if(ready&&Date.now()-lastActivity>30*60*1000)logout()},60000);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ready)window.AIWITH_SUPABASE.getAdminUser().then(user=>{if(!user)logout()}).catch(logout)});
    client.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'&&ready){ready=false;root.style.visibility='hidden';location.replace('/admin/')}});
    return true;
  }).catch(()=>{
    const box=document.createElement('div');box.className='aiwith-password-backdrop';
    box.innerHTML='<section class="aiwith-password-dialog"><h2>관리자 인증 연결 실패</h2><p>보안을 위해 관리자 화면을 열지 않았습니다. 새로고침하거나 잠시 후 다시 시도해 주세요.</p><a href="/">홈으로</a></section>';
    document.body.appendChild(box);return false;
  });
})();
