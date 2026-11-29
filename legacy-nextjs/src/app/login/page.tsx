import LoginForm from "./LoginForm";

type LoginSearchParams = Record<string, string | string[] | undefined>;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<LoginSearchParams>;
}) {
  const params = await searchParams;

  return (
    <LoginForm
      initialRole={params.role === "ADMIN" ? "ADMIN" : "STUDENT"}
      returnToRegistration={params.returnTo === "register"}
    />
  );
}
