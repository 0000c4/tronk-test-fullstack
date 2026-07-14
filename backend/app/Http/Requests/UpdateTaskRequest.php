<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateTaskRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => 'sometimes|required|string|min:3|max:255',
            'description' => 'nullable|string',
            'due_date' => 'nullable|date',
            'status' => 'nullable|in:pending,in_progress,completed',
        ];
    }

    public function messages(): array
    {
        return [
            'title.required' => 'Task title is required.',
            'title.min' => 'Title must be at least 3 characters.',
            'title.max' => 'Title may not be longer than 255 characters.',
            'due_date.date' => 'Please provide a valid date for the deadline.',
            'status.in' => 'Status must be one of: pending, in_progress, completed.',
        ];
    }
}