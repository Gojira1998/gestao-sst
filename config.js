/* ============================================================
   CONFIGURAÇÃO DO CONTROLE TST – DuoSST
   ============================================================ */
window.APP_CONFIG = {
  /* Configuração do projeto Firebase "controle-tst-duosst" */
  firebase: {
    apiKey: "AIzaSyDXjoXZnzqI3gBgBFfM_OAw_yZQ_v_dCHY",
    authDomain: "controle-tst-duosst.firebaseapp.com",
    projectId: "controle-tst-duosst",
    storageBucket: "controle-tst-duosst.firebasestorage.app",
    messagingSenderId: "790090803682",
    appId: "1:790090803682:web:ce2e055e645fd466a271bb"
  },

  /* E-mail(s) do USUÁRIO MASTER (vê e administra todas as empresas).
     Deve ser o mesmo e-mail que está nas regras do Firestore. */
  masters: ["larissabarcelosf@gmail.com"],

  /* false = fotos e PDFs ficam guardados no próprio banco (Firestore), no plano gratuito, até 5 MB por arquivo.
     true  = usa o Firebase Storage (exige o plano Blaze). */
  usarFotos: false
};
