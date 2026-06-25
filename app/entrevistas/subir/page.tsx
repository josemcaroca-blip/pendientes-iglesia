import { BackLink } from "@/components/back-link";
import { PageHeader } from "@/components/page-header";
import { UploadInterviewsForm } from "@/components/entrevistas/upload-interviews-form";

export default function SubirEntrevistasPage() {
  return (
    <>
      <PageHeader
        title="Subir entrevistas"
        subtitle="Reconoce entrevistas agendadas desde una imagen."
        action={<BackLink href="/entrevistas" />}
        actionPosition="right"
      />
      <UploadInterviewsForm />
    </>
  );
}
