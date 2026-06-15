import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import api from "../components/api"; 
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

interface Task {
  id: number;
  title: string;
  description: string;
  status: string;
  created_at: string;
}

function Dashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient(); 

  // Form States
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDescription, setNewTaskDescription] = useState("");
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");

  // Auth Guard
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) navigate("/login");
  }, [navigate]);

  // ==========================================
  // READ: The Smart Fetch Query
  // ==========================================
  const { data: tasks = [], isLoading, isError } = useQuery<Task[]>({
    queryKey: ["tasks"],
    queryFn: async () => {
      const response = await api.get("/tasks");
      return response.data.tasks || [];
    },
  });

  // ==========================================
  // CREATE Mutation
  // ==========================================
  const createTaskMutation = useMutation({
    mutationFn: (newTask: { title: string; description: string }) => 
      api.post("/tasks", newTask),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      setNewTaskTitle("");
      setNewTaskDescription("");
    },
  });

  // ==========================================
  // UPDATE Mutation (Handles status & edits)
  // ==========================================
  const updateTaskMutation = useMutation({
    mutationFn: (updatedTask: { id: number; title?: string; description?: string; status?: string }) => 
      api.put(`/tasks/${updatedTask.id}`, updatedTask),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      setEditingTaskId(null); 
    },
  });

  // ==========================================
  // DELETE Mutation
  // ==========================================
  const deleteTaskMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/tasks/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });

  // ==========================================
  // UI Click Handlers
  // ==========================================
  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    createTaskMutation.mutate({ title: newTaskTitle, description: newTaskDescription });
  };

  const handleToggleStatus = (id: number, currentStatus: string) => {
    const nextStatus = currentStatus === "completed" ? "pending" : "completed";
    updateTaskMutation.mutate({ id, status: nextStatus });
  };

  const startEditing = (task: Task) => {
    setEditingTaskId(task.id);
    setEditTitle(task.title);
    setEditDescription(task.description);
  };

  const handleSaveEdit = (id: number, currentStatus: string) => {
    if (!editTitle.trim()) return;
    updateTaskMutation.mutate({ id, title: editTitle, description: editDescription, status: currentStatus });
  };

  const handleDeleteTask = (id: number) => {
    if (window.confirm("Are you sure you want to delete this task?")) {
      deleteTaskMutation.mutate(id);
    }
  };

  return (
    <div>
      <Navbar />

      <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
        <h2>My Tasks</h2>

        {/* Create Task Form */}
        <form onSubmit={handleAddTask} style={{ background: "#fff", padding: "20px", borderRadius: "8px", border: "1px solid #ddd", marginBottom: "20px" }}>
          <div style={{ marginBottom: "10px" }}>
            <input type="text" placeholder="What needs to be done?" value={newTaskTitle} onChange={(e) => setNewTaskTitle(e.target.value)} required style={{ width: "100%", padding: "10px", borderRadius: "4px", border: "1px solid #ccc", boxSizing: "border-box" }} />
          </div>
          <div style={{ marginBottom: "10px" }}>
            <textarea placeholder="Details (Optional)" value={newTaskDescription} onChange={(e) => setNewTaskDescription(e.target.value)} style={{ width: "100%", padding: "10px", borderRadius: "4px", border: "1px solid #ccc", boxSizing: "border-box", minHeight: "60px" }} />
          </div>
          <button type="submit" disabled={createTaskMutation.isPending} style={{ padding: "10px 15px", background: "#0984e3", color: "white", border: "none", borderRadius: "4px", cursor: "pointer", opacity: createTaskMutation.isPending ? 0.7 : 1 }}>
            {createTaskMutation.isPending ? "Saving..." : "Add Task"}
          </button>
        </form>

        {/* Status Indicators */}
        {isLoading && <p>Loading tasks...</p>}
        {isError && <p style={{ color: "red" }}>Failed to load tasks from server.</p>}

        {!isLoading && tasks.length === 0 && !isError && (
          <p>You don't have any tasks yet! Use the form above to add one.</p>
        )}

        {/* Task List */}
        <ul style={{ listStyleType: "none", padding: 0 }}>
          {tasks.map((task: Task) => (
            <li 
              key={task.id} 
              style={{ 
                background: "#f1f2f6", margin: "10px 0", padding: "15px", borderRadius: "8px",
                borderLeft: task.status === "completed" ? "5px solid #2ed573" : "5px solid #ffa502",
                display: "flex", justifyContent: "space-between", alignItems: "flex-start"
              }}
            >
              {editingTaskId === task.id ? (
                // EDIT MODE
                <div style={{ flex: 1, paddingRight: "10px" }}>
                  <input type="text" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} style={{ width: "100%", padding: "8px", marginBottom: "5px", borderRadius: "4px", border: "1px solid #ccc", boxSizing: "border-box" }} />
                  <textarea value={editDescription} onChange={(e) => setEditDescription(e.target.value)} style={{ width: "100%", padding: "8px", borderRadius: "4px", border: "1px solid #ccc", boxSizing: "border-box", minHeight: "60px" }} />
                  <div style={{ marginTop: "10px", display: "flex", gap: "10px" }}>
                    <button onClick={() => handleSaveEdit(task.id, task.status)} style={{ padding: "6px 12px", background: "#0984e3", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}>Save</button>
                    <button onClick={() => setEditingTaskId(null)} style={{ padding: "6px 12px", background: "#a4b0be", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}>Cancel</button>
                  </div>
                </div>
              ) : (
                // VIEW MODE
                <>
                  <div style={{ flex: 1, paddingRight: "10px" }}>
                    <h3 style={{ margin: "0 0 5px 0", textDecoration: task.status === "completed" ? "line-through" : "none", color: task.status === "completed" ? "#a4b0be" : "#2f3542" }}>
                      {task.title}
                    </h3>
                    {task.description && <p style={{ margin: 0, color: "#57606f", fontSize: "14px", whiteSpace: "pre-wrap" }}>{task.description}</p>}
                  </div>

                  <div style={{ display: "flex", gap: "5px" }}>
                    <button onClick={() => handleToggleStatus(task.id, task.status)} style={{ padding: "6px 10px", background: task.status === "completed" ? "#747d8c" : "#2ed573", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}>
                      {task.status === "completed" ? "Undo" : "Done"}
                    </button>
                    <button onClick={() => startEditing(task)} style={{ padding: "6px 10px", background: "#f39c12", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}>Edit</button>
                    <button onClick={() => handleDeleteTask(task.id)} style={{ padding: "6px 10px", background: "#ff4757", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}>Del</button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default Dashboard;








// import { useEffect, useState } from "react";
// import { useNavigate } from "react-router-dom";
// import Navbar from "../components/Navbar";
// import api from "./api"; 

// interface Task {
//   id: number;
//   title: string;
//   description: string;
//   status: string;
//   created_at: string;
// }

// function Dashboard() {
//   const navigate = useNavigate();
  
//   const [tasks, setTasks] = useState<Task[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");

//   // State for Creating Tasks
//   const [newTaskTitle, setNewTaskTitle] = useState("");
//   const [newTaskDescription, setNewTaskDescription] = useState("");

//   // NEW: State for Editing Tasks
//   const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
//   const [editTitle, setEditTitle] = useState("");
//   const [editDescription, setEditDescription] = useState("");

//   useEffect(() => {
//     const token = localStorage.getItem("token");
//     if (!token) {
//       navigate("/login");
//       return; 
//     }

//     const fetchTasks = async () => {
//       try {
//         const response = await api.get("/tasks");
//         setTasks(response.data.tasks || []);
//       } catch (err) {
//         console.error("Failed to fetch tasks", err);
//         setError("Failed to load tasks. Your session might have expired.");
//       } finally {
//         setLoading(false); 
//       }
//     };

//     fetchTasks();
//   }, [navigate]);

//   // --- API HANDLERS ---

//   const handleAddTask = async (e: React.FormEvent) => {
//     e.preventDefault(); 
//     if (!newTaskTitle.trim()) return;

//     try {
//       const response = await api.post("/tasks", {
//         title: newTaskTitle,
//         description: newTaskDescription,
//       });
//       setTasks([...tasks, response.data.task]);
//       setNewTaskTitle("");
//       setNewTaskDescription("");
//     } catch (err) {
//       console.error("Failed to add task", err);
//       alert("Could not save task. Please try again.");
//     }
//   };

//   const handleToggleStatus = async (id: number, currentStatus: string) => {
//     const nextStatus = currentStatus === "completed" ? "pending" : "completed";
//     try {
//       const response = await api.put(`/tasks/${id}`, { status: nextStatus });
//       setTasks(tasks.map(task => task.id === id ? response.data.task : task));
//     } catch (err) {
//       console.error("Failed to update status", err);
//       alert("Could not update task status.");
//     }
//   };

//   const handleDeleteTask = async (id: number) => {
//     if (!window.confirm("Are you sure you want to delete this task?")) return;
//     try {
//       await api.delete(`/tasks/${id}`);
//       setTasks(tasks.filter(task => task.id !== id));
//     } catch (err) {
//       console.error("Failed to delete task", err);
//       alert("Could not delete task.");
//     }
//   };

//   // NEW: Start editing a specific task
//   const startEditing = (task: Task) => {
//     setEditingTaskId(task.id);
//     setEditTitle(task.title);
//     setEditDescription(task.description);
//   };

//   // NEW: Save the edited task
//   const handleSaveEdit = async (id: number, currentStatus: string) => {
//     if (!editTitle.trim()) return;

//     try {
//       // Send the updated title and description to Go
//       // We pass the currentStatus so it doesn't accidentally reset!
//       const response = await api.put(`/tasks/${id}`, {
//         title: editTitle,
//         description: editDescription,
//         status: currentStatus
//       });

//       // Update the UI with the new task data and close edit mode
//       setTasks(tasks.map(task => task.id === id ? response.data.task : task));
//       setEditingTaskId(null);
//     } catch (err) {
//       console.error("Failed to save edits", err);
//       alert("Could not save changes.");
//     }
//   };

//   return (
//     <div>
//       <Navbar />

//       <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
//         <h2>My Tasks</h2>

//         {/* Create Form */}
//         <form onSubmit={handleAddTask} style={{ background: "#fff", padding: "20px", borderRadius: "8px", border: "1px solid #ddd", marginBottom: "20px" }}>
//           <div style={{ marginBottom: "10px" }}>
//             <input type="text" placeholder="What needs to be done?" value={newTaskTitle} onChange={(e) => setNewTaskTitle(e.target.value)} required style={{ width: "100%", padding: "10px", borderRadius: "4px", border: "1px solid #ccc", boxSizing: "border-box" }} />
//           </div>
//           <div style={{ marginBottom: "10px" }}>
//             <textarea placeholder="Details (Optional)" value={newTaskDescription} onChange={(e) => setNewTaskDescription(e.target.value)} style={{ width: "100%", padding: "10px", borderRadius: "4px", border: "1px solid #ccc", boxSizing: "border-box", minHeight: "60px" }} />
//           </div>
//           <button type="submit" style={{ padding: "10px 15px", background: "#0984e3", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}>Add Task</button>
//         </form>

//         {loading && <p>Loading tasks...</p>}
//         {error && <p style={{ color: "red" }}>{error}</p>}

//         {!loading && tasks.length === 0 && !error && (
//           <p>You don't have any tasks yet! Use the form above to add one.</p>
//         )}

//         {/* Task List */}
//         <ul style={{ listStyleType: "none", padding: 0 }}>
//           {tasks.map((task) => (
//             <li 
//               key={task.id} 
//               style={{ 
//                 background: "#f1f2f6", margin: "10px 0", padding: "15px", borderRadius: "8px",
//                 borderLeft: task.status === "completed" ? "5px solid #2ed573" : "5px solid #ffa502",
//                 display: "flex", justifyContent: "space-between", alignItems: "flex-start"
//               }}
//             >
              
//               {/* CONDITIONAL RENDERING: Edit Mode vs View Mode */}
//               {editingTaskId === task.id ? (
//                 // --- EDIT MODE UI ---
//                 <div style={{ flex: 1, paddingRight: "10px" }}>
//                   <input 
//                     type="text" 
//                     value={editTitle} 
//                     onChange={(e) => setEditTitle(e.target.value)}
//                     style={{ width: "100%", padding: "8px", marginBottom: "5px", borderRadius: "4px", border: "1px solid #ccc", boxSizing: "border-box" }}
//                   />
//                   <textarea 
//                     value={editDescription} 
//                     onChange={(e) => setEditDescription(e.target.value)}
//                     style={{ width: "100%", padding: "8px", borderRadius: "4px", border: "1px solid #ccc", boxSizing: "border-box", minHeight: "60px" }}
//                   />
//                   <div style={{ marginTop: "10px", display: "flex", gap: "10px" }}>
//                     <button onClick={() => handleSaveEdit(task.id, task.status)} style={{ padding: "6px 12px", background: "#0984e3", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}>Save</button>
//                     <button onClick={() => setEditingTaskId(null)} style={{ padding: "6px 12px", background: "#a4b0be", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}>Cancel</button>
//                   </div>
//                 </div>
//               ) : (
//                 // --- NORMAL VIEW MODE UI ---
//                 <>
//                   <div style={{ flex: 1, paddingRight: "10px" }}>
//                     <h3 style={{ margin: "0 0 5px 0", textDecoration: task.status === "completed" ? "line-through" : "none", color: task.status === "completed" ? "#a4b0be" : "#2f3542" }}>
//                       {task.title}
//                     </h3>
//                     {task.description && <p style={{ margin: 0, color: "#57606f", fontSize: "14px" }}>{task.description}</p>}
//                   </div>

//                   {/* Action Buttons */}
//                   <div style={{ display: "flex", gap: "5px" }}>
//                     <button 
//                       onClick={() => handleToggleStatus(task.id, task.status)}
//                       style={{ padding: "6px 10px", background: task.status === "completed" ? "#747d8c" : "#2ed573", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}
//                     >
//                       {task.status === "completed" ? "Undo" : "Done"}
//                     </button>
//                     <button 
//                       onClick={() => startEditing(task)}
//                       style={{ padding: "6px 10px", background: "#f39c12", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}
//                     >
//                       Edit
//                     </button>
//                     <button 
//                       onClick={() => handleDeleteTask(task.id)}
//                       style={{ padding: "6px 10px", background: "#ff4757", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}
//                     >
//                       Del
//                     </button>
//                   </div>
//                 </>
//               )}
//             </li>
//           ))}
//         </ul>
//       </div>
//     </div>
//   );
// }

// export default Dashboard;