import { LocalNotifications } from '@capacitor/local-notifications';
import { TaskWithDate } from '@/types';
import { format, parseISO, subMinutes, isAfter, startOfDay } from 'date-fns';
import { showError } from './toast';

// Уникальный идентификатор для каждой задачи-уведомления
const getNotificationId = (taskId: string, taskDate: string) => {
  // Используем комбинацию ID задачи и даты, чтобы различать экземпляры повторяющихся задач
  return `${taskId}-${format(parseISO(taskDate), 'yyyyMMdd')}`;
};

export const requestNotificationPermissions = async () => {
  try {
    const result = await LocalNotifications.requestPermissions();
    if (result.display === 'granted') {
      console.log('Разрешение на уведомления получено.');
      return true;
    } else {
      console.warn('Разрешение на уведомления не получено.');
      showError('Для получения уведомлений, пожалуйста, разрешите их в настройках приложения.');
      return false;
    }
  } catch (error) {
    console.error('Ошибка при запросе разрешений на уведомления:', error);
    showError('Не удалось запросить разрешения на уведомления.');
    return false;
  }
};

export const scheduleTaskNotification = async (task: TaskWithDate) => {
  // Не планируем уведомления для завершенных задач
  if (task.completed) {
    await cancelTaskNotification(task.id, task.date);
    return;
  }

  const taskDateTime = parseISO(`${task.date}T${task.time}`);
  const notificationTime = subMinutes(taskDateTime, 15); // Уведомление за 15 минут до начала

  // Не планируем уведомления для задач, которые уже прошли
  if (isAfter(new Date(), notificationTime)) {
    console.log(`Задача ${task.text} уже прошла или слишком близко, уведомление не будет запланировано.`);
    return;
  }

  const id = getNotificationId(task.id, task.date);

  try {
    await LocalNotifications.schedule({
      notifications: [
        {
          id: parseInt(id.replace(/[^0-9]/g, '').substring(0, 9)), // Преобразуем в числовой ID
          title: 'Напоминание о задаче',
          body: `${task.text} начнется через 15 минут. Категория: ${task.category}.`,
          schedule: { at: notificationTime },
          sound: 'default',
          attachments: [],
          actionTypeId: '',
          extra: {
            taskId: task.id,
            taskDate: task.date,
          },
        },
      ],
    });
    console.log(`Уведомление для задачи "${task.text}" запланировано на ${format(notificationTime, 'HH:mm dd.MM.yyyy')}`);
  } catch (error) {
    console.error('Ошибка при планировании уведомления:', error);
    showError('Не удалось запланировать уведомление для задачи.');
  }
};

export const cancelTaskNotification = async (taskId: string, taskDate: string) => {
  const id = getNotificationId(taskId, taskDate);
  try {
    await LocalNotifications.cancel({
      notifications: [{ id: parseInt(id.replace(/[^0-9]/g, '').substring(0, 9)) }],
    });
    console.log(`Уведомление для задачи ${taskId} на дату ${taskDate} отменено.`);
  } catch (error) {
    console.error('Ошибка при отмене уведомления:', error);
  }
};

export const cancelAllTaskNotifications = async () => {
  try {
    await LocalNotifications.cancel({ notifications: [] }); // Отменяет все запланированные уведомления
    console.log('Все уведомления отменены.');
  } catch (error) {
    console.error('Ошибка при отмене всех уведомлений:', error);
  }
};