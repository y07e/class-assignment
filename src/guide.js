document.querySelector('#code').textContent=CODE;
document.querySelector('#copy').onclick=async()=>{const m=document.querySelector('#done');
  try{await navigator.clipboard.writeText(CODE);m.textContent='복사했습니다';}
  catch{document.querySelector('details').open=true;getSelection().selectAllChildren(document.querySelector('#code'));m.textContent='아래 코드가 선택되었습니다. Ctrl+C를 누르세요';}};
