import ProfileForm from "@/components/ProfileForm";
import Link from "next/link";

export default function StudentProfilePage() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-8 space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">My Profile</h1>
      <ProfileForm />
      <div>
        <Link href="/student/change-password" className="btn-secondary">Change password</Link>
      </div>
    </div>
  );
}
