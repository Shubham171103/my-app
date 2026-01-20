import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Project from "@/models/Project";
import Task from "@/models/Task";
import { getCurrentUser } from "@/lib/auth";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ projectId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { projectId } = await context.params; // ✅ FIX

    await connectDB();

    const project = await Project.findById(projectId);
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    if (project.userId.toString() !== user.userId) {
      return NextResponse.json({ error: "Unauthorized to delete this project" }, { status: 403 });
    }

    await Task.deleteMany({ projectId });
    await Project.findByIdAndDelete(projectId);

    return NextResponse.json({ message: "Project deleted successfully" });
  } catch (error) {
    console.error("DELETE /api/project/[projectId] error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
