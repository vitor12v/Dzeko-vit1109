import { pedirSenha } from '@/app/acoes/conta'; import { Formulario } from '@/componentes/cliente'; import { Campo } from '@/componentes/ui';
export const metadata = { title: 'Nova senha' };
export default function P() { return <main id="c" className="w"><div className="meio pilha"><h1>Vamos trocar sua senha</h1><p>Se houver uma conta com este e-mail, mandamos um código.</p><Formulario acao={pedirSenha} botao="Mandar código"><Campo l="E-mail" name="email" type="email" autoComplete="email" required /></Formulario></div></main>; }
