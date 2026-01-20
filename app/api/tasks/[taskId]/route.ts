import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Task from '@/models/Task';
import Project from '@/models/Project';
import { getCurrentUser } from '@/lib/auth';



export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ taskId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { taskId } = await context.params; // ✅ FIX
    const { completed } = await request.json();

    if (typeof completed !== "boolean") {
      return NextResponse.json({ error: "Completed must be a boolean" }, { status: 400 });
    }

    await connectDB();

    const task = await Task.findById(taskId);
    if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

    const project = await Project.findById(task.projectId);
    if (!project || project.userId.toString() !== user.userId) {
      return NextResponse.json({ error: "Unauthorized to update this task" }, { status: 403 });
    }

    task.completed = completed;
    await task.save();

    return NextResponse.json({ task });
  } catch (error) {
    console.error("PATCH /api/tasks/[taskId] error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}


export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ taskId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { taskId } = await context.params; // ✅ FIX

    await connectDB();

    const task = await Task.findById(taskId);
    if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

    const project = await Project.findById(task.projectId);
    if (!project || project.userId.toString() !== user.userId) {
      return NextResponse.json({ error: "Unauthorized to delete this task" }, { status: 403 });
    }

    await Task.findByIdAndDelete(taskId);

    return NextResponse.json({ message: "Task deleted successfully" });
  } catch (error) {
    console.error("DELETE /api/tasks/[taskId] error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
