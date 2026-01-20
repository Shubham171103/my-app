'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import TaskForm from '@/components/TaskForm';
import TaskItem from '@/components/TaskItem';
import { Button } from '@/components/ui/button';

interface Project {
  _id: string;
  name: string;
  description: string;
}

interface Task {
  _id: string;
  title: string;
  description: string;
  completed: boolean;
}

export default function ProjectPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateProject, setShowCreateProject] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const fetchProjects = async () => {
    try {
      const response = await fetch('/api/project', { cache: 'no-store' });

      if (response.status === 401) {
        router.push('/login');
        return;
      }

      const data = await response.json();
      setProjects(data.projects || []);
      
      if (data.projects && data.projects.length > 0 && !selectedProject) {
        setSelectedProject(data.projects[0]);
      }
    } catch (err) {
      setError('Failed to load projects');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchTasks = async (projectId: string) => {
    try {
      const response = await fetch(`/api/tasks?projectId=${projectId}`, { cache: 'no-store' });

      if (response.status === 401) {
        router.push('/login');
        return;
      }

      const data = await response.json();
      setTasks(data.tasks || []);
    } catch (err) {
      setError('Failed to load tasks');
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  useEffect(() => {
    if (selectedProject) {
      fetchTasks(selectedProject._id);
    }
  }, [selectedProject]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!projectName.trim()) {
      setError('Project name is required');
      return;
    }

    setIsCreating(true);

    try {
      const response = await fetch('/api/project', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: projectName, description: projectDescription }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create project');
      }

      setProjects([data.project, ...projects]);
      setSelectedProject(data.project);
      setShowCreateProject(false);
      setProjectName('');
      setProjectDescription('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create project');
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    if (!confirm('Are you sure you want to delete this project? All tasks will be deleted.')) {
      return;
    }

    try {
      const response = await fetch(`/api/project/${projectId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete project');
      }

      const updatedProjects = projects.filter(p => p._id !== projectId);
      setProjects(updatedProjects);
      
      if (selectedProject?._id === projectId) {
        setSelectedProject(updatedProjects[0] || null);
        setTasks([]);
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete project');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  const refreshTasks = () => {
    if (selectedProject) {
      fetchTasks(selectedProject._id);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">Project Manager</h1>
          <Button variant="outline" onClick={handleLogout}>
            Logout
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="md:col-span-1 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold">Projects</h2>
              <Button size="sm" onClick={() => setShowCreateProject(!showCreateProject)}>
                {showCreateProject ? 'Cancel' : 'New'}
              </Button>
            </div>

            {showCreateProject && (
              <form onSubmit={handleCreateProject} className="bg-white p-4 rounded-lg border space-y-3">
                {error && (
                  <div className="bg-red-50 text-red-600 p-2 rounded-md text-sm">
                    {error}
                  </div>
                )}

                <div>
                  <input
                    type="text"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    placeholder="Project name"
                    disabled={isCreating}
                  />
                </div>

                <div>
                  <textarea
                    value={projectDescription}
                    onChange={(e) => setProjectDescription(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    placeholder="Description (optional)"
                    rows={2}
                    disabled={isCreating}
                  />
                </div>

                <Button type="submit" disabled={isCreating} size="sm" className="w-full">
                  {isCreating ? 'Creating...' : 'Create'}
                </Button>
              </form>
            )}

            {projects.length === 0 ? (
              <div className="bg-white rounded-lg border p-4 text-center text-gray-500 text-sm">
                No projects yet
              </div>
            ) : (
              <div className="space-y-2">
                {projects.map((project) => (
                  <div
                    key={project._id}
                    className={`bg-white p-3 rounded-lg border cursor-pointer transition-colors ${
                      selectedProject?._id === project._id
                        ? 'border-blue-500 bg-blue-50'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <div
                      onClick={() => setSelectedProject(project)}
                      className="flex-1"
                    >
                      <h3 className="font-medium text-sm">{project.name}</h3>
                      {project.description && (
                        <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                          {project.description}
                        </p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteProject(project._id);
                      }}
                      className="mt-2 w-full text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      Delete Project
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="md:col-span-3">
            {!selectedProject ? (
              <div className="bg-white rounded-lg border p-8 text-center text-gray-500">
                Select or create a project to get started
              </div>
            ) : (
              <div className="space-y-6">
                <div className="bg-white rounded-lg shadow-sm border p-6">
                  <h2 className="text-2xl font-bold text-gray-900">{selectedProject.name}</h2>
                  {selectedProject.description && (
                    <p className="text-gray-600 mt-2">{selectedProject.description}</p>
                  )}
                </div>

                <TaskForm projectId={selectedProject._id} onTaskCreated={refreshTasks} />

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Tasks ({tasks.length})
                  </h3>

                  {tasks.length === 0 ? (
                    <div className="bg-white rounded-lg border p-8 text-center text-gray-500">
                      No tasks yet. Create your first task above.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {tasks.map((task) => (
                        <TaskItem key={task._id} task={task} onTaskUpdated={refreshTasks} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}