import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { Task, TaskWithDate } from "@/types";
import { format, startOfDay, addDays, addWeeks, addMonths, isBefore, isEqual, isAfter, addYears, subDays, setDate, setMonth, getDay, getMonth, getDate } from "date-fns";
import { showError } from "@/utils/toast";
import { useAuth } from "@/components/Auth";

export const useTasks = () => {
  const { user } = useAuth();

  const { data: masterTasks = [], isLoading, error: fetchError } = useQuery<Task[]>({
    queryKey: ['reminders', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('reminders')
        .select('*')
        .eq('user_id', user.id);
      if (error) {
        console.error("Error fetching tasks:", error);
        showError(`Ошибка загрузки задач: ${error.message}`);
        throw new Error(error.message);
      }
      return data || [];
    },
    enabled: !!user,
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
        // Corrected: Ensure 'completed' status is passed for non-recurring tasks
        instances.push({ ...master, date: master.start_date, completed: master.completed });
        return;
      }

      const recurrenceStopDate = master.recurrence_end_date ? startOfDay(new Date(master.recurrence_end_date)) : rangeEnd;
      let currentDate = masterStartDate;

      // Adjust start date for custom_weekly_days if masterStartDate is not one of the repeat days
      if (master.recurrence_rule === 'custom_weekly_days' && master.repeat_days_of_week && master.repeat_days_of_week.length > 0) {
        let foundValidStart = false;
        let tempDate = new Date(masterStartDate);
        for (let i = 0; i < 7; i++) { // Check up to 7 days forward
          if (master.repeat_days_of_week.includes(getDay(tempDate))) {
            currentDate = tempDate;
            foundValidStart = true;
            break;
          }
          tempDate = addDays(tempDate, 1);
        }
        if (!foundValidStart) return; // If no valid start day found within a week, skip this task
      }

      while (isBefore(currentDate, recurrenceStopDate) || isEqual(currentDate, recurrenceStopDate)) {
        if (isAfter(currentDate, rangeEnd)) break;

        const dateKey = format(currentDate, 'yyyy-MM-dd');
        let shouldAddInstance = false;

        if (master.recurrence_rule === 'custom_weekly_days') {
          if (master.repeat_days_of_week && master.repeat_days_of_week.includes(getDay(currentDate))) {
            shouldAddInstance = true;
          }
        } else if (master.recurrence_rule === 'annually') {
          if (master.repeat_month !== null && master.repeat_month_day !== null &&
              getMonth(currentDate) + 1 === master.repeat_month &&
              getDate(currentDate) === master.repeat_month_day) {
            shouldAddInstance = true;
          }
        } else {
          shouldAddInstance = true; // For daily, weekly, monthly, custom_interval
        }

        if (shouldAddInstance && (isAfter(currentDate, rangeStart) || isEqual(currentDate, rangeStart))) {
          if (!master.deleted_instances[dateKey]) {
            instances.push({
              ...master,
              date: dateKey,
              completed: !!master.completed_instances[dateKey],
            });
          }
        }

        // Advance currentDate based on recurrence rule
        switch (master.recurrence_rule) {
          case 'daily':
            currentDate = addDays(currentDate, 1);
            break;
          case 'custom_interval':
            currentDate = addDays(currentDate, master.repeat_interval || 1);
            break;
          case 'weekly':
            currentDate = addWeeks(currentDate, 1);
            break;
          case 'custom_weekly_days':
            // Find the next valid day of the week
            let nextDay = addDays(currentDate, 1);
            let foundNextDay = false;
            for (let i = 0; i < 7; i++) {
              if (master.repeat_days_of_week && master.repeat_days_of_week.includes(getDay(nextDay))) {
                currentDate = nextDay;
                foundNextDay = true;
                break;
              }
              nextDay = addDays(nextDay, 1);
            }
            if (!foundNextDay) { // If no next day found in a week, break loop
              currentDate = addDays(recurrenceStopDate, 1); // Force exit
            }
            break;
          case 'monthly':
            currentDate = addMonths(currentDate, 1);
            break;
          case 'annually':
            // Advance to the next year, keeping the same month and day
            let nextYearDate = new Date(currentDate.getFullYear() + 1, getMonth(currentDate), getDate(currentDate));
            // If the original task had a specific month/day, use that for annual recurrence
            if (master.repeat_month !== null && master.repeat_month_day !== null) {
              nextYearDate = setDate(setMonth(nextYearDate, master.repeat_month - 1), master.repeat_month_day);
            }
            currentDate = nextYearDate;
            break;
          default:
            currentDate = addDays(recurrenceStopDate, 1); // Force exit for unknown rules
            break;
        }
      }
    });
    return instances.sort((a, b) => new Date(`${a.date}T${a.time}`).getTime() - new Date(`${b.date}T${b.time}`).getTime());
  }, [masterTasks]);

  return { tasks: allTaskInstances, isLoading, error: fetchError };
};