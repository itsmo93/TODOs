import LoginForm from '../components/auth/LoginForm';

export default function LoginPage() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', padding: 24 }}>
      <LoginForm />
    </div>
  );
}
