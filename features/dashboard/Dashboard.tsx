import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { roomsApi } from '../../lib/api';
import { Link } from 'react-router-dom';
import { Plus, Users, Clock, Loader2, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';

export const Dashboard: React.FC = () => {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { register, handleSubmit, reset } = useForm<{ name: string }>();

  const { data: rooms, isLoading, error } = useQuery({
    queryKey: ['rooms'],
    queryFn: () => roomsApi.getAll(),
  });

  const createRoomMutation = useMutation({
    mutationFn: roomsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
      setIsModalOpen(false);
      reset();
      toast.success("Room created successfully!");
    },
    onError: () => toast.error("Failed to create room.")
  });

  const onSubmit = (data: { name: string }) => {
    createRoomMutation.mutate(data);
  };

  if (isLoading) return <div className="flex justify-center p-20"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>;
  if (error) return <div className="text-center text-red-500 p-20">Error loading rooms</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Study Rooms</h1>
          <p className="text-slate-500 mt-1">Join a room to collaborate and focus.</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center px-4 py-2 bg-primary text-white rounded-md hover:bg-blue-700 transition-colors shadow-sm"
        >
          <Plus className="h-5 w-5 mr-2" />
          New Room
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {rooms?.map((room) => (
          <div key={room.id} className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow duration-200 overflow-hidden flex flex-col">
            <div className="p-6 flex-1">
              <h3 className="text-xl font-semibold text-slate-900 mb-2">{room.name}</h3>
              <div className="flex items-center text-sm text-slate-500 space-x-4">
                <div className="flex items-center">
                  <Users className="h-4 w-4 mr-1" />
                  {room.participants.length} Active
                </div>
                <div className="flex items-center">
                  <Clock className="h-4 w-4 mr-1" />
                  Focus Timer
                </div>
              </div>
            </div>
            <div className="bg-slate-50 px-6 py-4 border-t border-slate-100">
              <Link
                to={`/room/${room.id}`}
                className="inline-flex items-center text-sm font-medium text-primary hover:text-blue-800"
              >
                Join Room <ArrowRight className="h-4 w-4 ml-1" />
              </Link>
            </div>
          </div>
        ))}
        {rooms?.length === 0 && (
          <div className="col-span-full text-center py-20 bg-white rounded-xl border border-dashed border-slate-300">
            <p className="text-slate-500">No active rooms found. Create one to get started!</p>
          </div>
        )}
      </div>

      {/* Simple Modal Implementation */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-200">
            <h2 className="text-xl font-bold mb-4">Create New Room</h2>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Room Name</label>
                <input
                  {...register("name", { required: true })}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 focus:ring-1 focus:ring-primary focus:border-primary outline-none"
                  placeholder="e.g., Deep Work Station"
                  autoFocus
                />
              </div>
              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createRoomMutation.isPending}
                  className="px-4 py-2 bg-primary text-white rounded-md hover:bg-blue-700 flex items-center"
                >
                  {createRoomMutation.isPending && <Loader2 className="animate-spin h-4 w-4 mr-2" />}
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};