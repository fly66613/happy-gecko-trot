import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { Task, TaskWithDate } from "@/types";
import { format, startOfDay, addDays, addWeeks, addMonths, isBefore, isEqual, isAfter, addYears, subDays } from "date-fns";
import { showError } from "@/utils/toast";

export const useTasks = () => {
  const { data: masterTasks = [], isLoading, error: fetchError } = useQuery<Task[]>({
    queryKey: ['reminders'],
    queryFn: async () => {
      const { data, error } = await supabase.from('reminders').select('*');
      if (error) {
        console.error("Error fetching tasks:", error);
        showError(`Ошибка загрузки задач: ${error.message}`);
        throw new Error(error.message);
      }
      // Sanitize data to prevent crashes if DB schema is incorrect
      const sanitizedData = data?.map(task => ({
        ...task,
        tags: Array.isArray(task.tags) ? task.tags : [],
      }));
      return sanitizedData || [];
    },
  });

  const allTaskInstances = useMemo((): TaskWithDate[] => {
    const instances: TaskWithDate[] = [];
    const today = startOfDay(new Date());
    const rangeStart = subDays(today, 30); // Look back 30 days
    const rangeEnd = addYears(today, 1); // Look forward 1 year

    masterTasks.forEach(master => {
      const masterStartDate = startOfDay(new Date(master.start_date));
      
      if (master.recurrence_rule === 'none') {
        if (isAfter(masterStartDate, rangeEnd) || isBefore(masterStartDate, rangeStart)) return;
        if (master.deleted_instances[master.start_date]) return;
        instances.push({ ...master, date: master.start_date });
        return;
      }

      const recurrenceStopDate = master.recurrence_end_date ? startOfDay(new Date(master.recurrence_end_date)) : rangeEnd;
      let currentDate = masterStartDate;

      while (isBefore(currentDate, recurrenceStopDate) || isEqual(currentDate, recurrenceStopDate)) {
        if (isAfter(currentDate, rangeEnd)) break;

        if (isAfter(currentDate, rangeStart) || isEqual(currentDate, rangeStart)) {
          const dateKey = format(currentDate, 'yyyy-MM-dd');
          if (!master.deleted_instances[dateKey]) {
            instances.push({
              ...master,
              date: dateKey,
              completed: !!master.completed_instances[dateKey],
            });
          }
        }

        switch (master.recurrence_rule) {
          case 'daily': currentDate = addDays(currentDate, 1); break;
          case 'weekly': currentDate = addWeeks(currentDate, 1); break;
          case 'monthly': currentDate = addMonths(currentDate, 1); break;
          default: currentDate = addDays(recurrenceStopDate, 1); break;
        }
      }
    });
    return instances.sort((a, b) => new Date(`${a.date}T${a.time}`).getTime() - new Date(`${b.date}T${b.time}`).getTime());
  }, [masterTasks]);

  return { tasks: allTaskInstances, isLoading, error: fetchError };
};