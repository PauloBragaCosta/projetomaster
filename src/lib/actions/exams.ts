"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { eq, desc, and } from "drizzle-orm";
import { getLabDb, labSchema } from "@/lib/db/lab/connection";
import { masterDb, schema as masterSchema } from "@/lib/db/master";
import { requireLabAccess } from "@/lib/auth/guards";
import { stackServerApp } from "@/lib/stack/server";

// ============================================
// Helpers
// ============================================

async function getLabBySlug(slug: string) {
    const [lab] = await masterDb
        .select()
        .from(masterSchema.laboratories)
        .where(eq(masterSchema.laboratories.slug, slug))
        .limit(1);
    return lab;
}

// ============================================
// Actions
// ============================================

export async function listExams(labSlug: string, patientId?: string) {
    const lab = await getLabBySlug(labSlug);
    if (!lab) throw new Error("Laboratório não encontrado");

    await requireLabAccess(lab.id);
    const db = await getLabDb(lab.id);

    let query = db.select({
        exam: labSchema.exams,
        patient: labSchema.patients,
    })
        .from(labSchema.exams)
        .leftJoin(labSchema.patients, eq(labSchema.exams.patientId, labSchema.patients.id))
        .orderBy(desc(labSchema.exams.requestedAt));

    if (patientId) {
        // @ts-ignore - drizzle type complexity with dynamic conditional
        query = query.where(eq(labSchema.exams.patientId, patientId));
    }

    return query;
}

export async function getExam(labSlug: string, examId: string) {
    const lab = await getLabBySlug(labSlug);
    if (!lab) throw new Error("Laboratório não encontrado");

    await requireLabAccess(lab.id);
    const db = await getLabDb(lab.id);

    const [result] = await db
        .select({
            exam: labSchema.exams,
            patient: labSchema.patients,
        })
        .from(labSchema.exams)
        .leftJoin(labSchema.patients, eq(labSchema.exams.patientId, labSchema.patients.id))
        .where(eq(labSchema.exams.id, examId))
        .limit(1);

    return result;
}

const createExamSchema = z.object({
    patientId: z.string().uuid(),
    examType: z.string().min(2, "Tipo de exame obrigatório"),
    notes: z.string().optional(),
});

export async function createExam(labSlug: string, formData: FormData) {
    const lab = await getLabBySlug(labSlug);
    if (!lab) throw new Error("Laboratório não encontrado");

    await requireLabAccess(lab.id);
    const user = await stackServerApp.getUser();

    const data = createExamSchema.parse({
        patientId: formData.get("patientId"),
        examType: formData.get("examType"),
        notes: formData.get("notes"),
    });

    const db = await getLabDb(lab.id);

    await db.insert(labSchema.exams).values({
        patientId: data.patientId,
        examType: data.examType,
        status: "pending",
        requestedBy: user?.id || "system",
        notes: data.notes || null,
    });

    revalidatePath(`/${labSlug}/exams`);
    revalidatePath(`/${labSlug}/patients/${data.patientId}`);
}

export async function updateExamStatus(
    labSlug: string,
    examId: string,
    status: "pending" | "in_progress" | "completed" | "cancelled"
) {
    const lab = await getLabBySlug(labSlug);
    if (!lab) throw new Error("Laboratório não encontrado");

    await requireLabAccess(lab.id);
    const user = await stackServerApp.getUser();
    const db = await getLabDb(lab.id);

    const updates: any = { status };
    if (status === "in_progress" || status === "completed") {
        updates.performedBy = user?.id;
        updates.performedAt = new Date(); // Or separate for started/finished
    }

    await db
        .update(labSchema.exams)
        .set(updates)
        .where(eq(labSchema.exams.id, examId));

    revalidatePath(`/${labSlug}/exams`);
    revalidatePath(`/${labSlug}/exams/${examId}`);
}
