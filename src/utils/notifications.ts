import { LocalNotifications } from '@capacitor/local-notifications';
import { TaskWithDate } from '@/types';
import { format, parseISO, subMinutes, isAfter, startOfDay } from 'date-fns';
import { showError } from './toast';

// Уникальный идентификатор для каждой задачи-уведомления
const getNotificationId = (taskId: string, taskDate: string, type: 'pre' | 'on-time') => {
  // Используем комбинацию ID задачи, даты и типа, чтобы различать экземпляры повторяющихся задач и типы уведомлений
  return `${taskId}-${format(parseISO(taskDate), 'yyyyMMdd')}-${type}`;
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
  const preNotificationTime = subMinutes(taskDateTime, 15); // Уведомление за 15 минут до начала

  const notificationsToSchedule = [];

  // Уведомление за 15 минут
  if (isAfter(preNotificationTime, new Date())) {
    const preId = getNotificationId(task.id, task.date, 'pre');
    notificationsToSchedule.push({
      id: parseInt(preId.replace(/[^0-9]/g, '').substring(0, 9)),
      title: 'Напоминание о задаче',
      body: `${task.text} начнется через 15 минут. Категория: ${task.category}.`,
      schedule: { at: preNotificationTime },
      sound: 'default',
      attachments: [],
      actionTypeId: '',
      extra: {
        taskId: task.id,
        taskDate: task.date,
        type: 'pre',
      },
    });
    console.log(`Уведомление для задачи "${task.text}" (за 15 мин) запланировано на ${format(preNotificationTime, 'HH:mm dd.MM.yyyy')}`);
  } else {
    // Если время для предварительного уведомления уже прошло, отменяем его, если оно было запланировано
    await cancelTaskNotification(task.id, task.date, 'pre');
  }

  // Уведомление в момент начала задачи
  if (isAfter(taskDateTime, new Date())) {
    const onTimeId = getNotificationId(task.id, task.date, 'on-time');
    notificationsToSchedule.push({
      id: parseInt(onTimeId.replace(/[^0-9]/g, '').substring(0, 9)),
      title: 'Задача начинается сейчас!',
      body: `${task.text} начинается прямо сейчас. Категория: ${task.category}.`,
      schedule: { at: taskDateTime },
      sound: 'default',
      attachments: [],
      actionTypeId: '',
      extra: {
        taskId: task.id,
        taskDate: task.date,
        type: 'on-time',
      },
    });
    console.log(`Уведомление для задачи "${task.text}" (в момент начала) запланировано на ${format(taskDateTime, 'HH:mm dd.MM.yyyy')}`);
  } else {
    // Если время для уведомления в момент начала уже прошло, отменяем его
    await cancelTaskNotification(task.id, task.date, 'on-time');
  }

  try {
    if (notificationsToSchedule.length > 0) {
      await LocalNotifications.schedule({ notifications: notificationsToSchedule });
    }
  } catch (error) {
    console.error('Ошибка при планировании уведомления:', error);
    showError('Не удалось запланировать уведомление для задачи.');
  }
};

export const cancelTaskNotification = async (taskId: string, taskDate: string, type?: 'pre' | 'on-time') => {
  const notificationsToCancel = [];

  if (type === 'pre' || type === undefined) {
    const preId = getNotificationId(taskId, taskDate, 'pre');
    notificationsToCancel.push({ id: parseInt(preId.replace(/[^0-9]/g, '').substring(0, 9)) });
  }
  if (type === 'on-time' || type === undefined) {
    const onTimeId = getNotificationId(taskId, taskDate, 'on-time');
    notificationsToCancel.push({ id: parseInt(onTimeId.replace(/[^0-9]/g, '').substring(0, 9)) });
  }

  try {
    if (notificationsToCancel.length > 0) {
      await LocalNotifications.cancel({ notifications: notificationsToCancel });
      console.log(`Уведомления для задачи ${taskId} на дату ${taskDate} (тип: ${type || 'все'}) отменены.`);
    }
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