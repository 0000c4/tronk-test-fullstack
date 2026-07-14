<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreTaskRequest;
use App\Http\Requests\UpdateTaskRequest;
use App\Models\Task;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TaskController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = $user->isAdmin()
            ? Task::query()
            : Task::where('user_id', $user->id);

        // Search
        if ($request->has('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        // Filter by status
        if ($request->has('status') && in_array($request->status, ['pending', 'in_progress', 'completed'])) {
            $query->where('status', $request->status);
        }

        // Sort
        $sortField = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');

        $allowedSorts = ['title', 'status', 'due_date', 'created_at'];
        if (in_array($sortField, $allowedSorts)) {
            $query->orderBy($sortField, $sortOrder === 'asc' ? 'asc' : 'desc');
        }

        $perPage = min((int) $request->get('per_page', 15), 50);
        $tasks = $query->with('user:id,name')->paginate($perPage);

        return response()->json($tasks);
    }

    public function store(StoreTaskRequest $request): JsonResponse
    {
        $task = Task::create([
            'user_id' => $request->user()->id,
            'title' => $request->title,
            'description' => $request->description,
            'due_date' => $request->due_date,
            'status' => $request->status ?? 'pending',
        ]);

        return response()->json([
            'message' => 'Task created successfully.',
            'task' => $task->load('user:id,name'),
        ], 201);
    }

    public function show(Request $request, Task $task): JsonResponse
    {
        if (!$this->canAccess($request->user(), $task)) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        return response()->json([
            'task' => $task->load('user:id,name'),
        ]);
    }

    public function update(UpdateTaskRequest $request, Task $task): JsonResponse
    {
        if (!$this->canAccess($request->user(), $task)) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $task->update($request->validated());

        return response()->json([
            'message' => 'Task updated successfully.',
            'task' => $task->fresh()->load('user:id,name'),
        ]);
    }

    public function destroy(Request $request, Task $task): JsonResponse
    {
        if (!$this->canAccess($request->user(), $task)) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $task->delete();

        return response()->json([
            'message' => 'Task deleted successfully.',
        ]);
    }

    private function canAccess($user, Task $task): bool
    {
        return $user->isAdmin() || $task->user_id === $user->id;
    }
}