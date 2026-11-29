import ChangePasswordForm from "@/components/ChangePasswordForm";

export default function StudentChangePasswordPage() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-8 space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Change Password</h1>
      <ChangePasswordForm />
    </div>
  );
}
