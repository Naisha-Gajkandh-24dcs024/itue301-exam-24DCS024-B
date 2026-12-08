const appointmentEvents = require('../events/appointmentEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const registerReminderListener = () => {
  appointmentEvents.on('appointment-booked', async (payload) => {
    try {
      const { appointmentNo, doctorName, date, timeSlot } = payload || {};
      console.log(
        `[REMINDER] start | ${new Date().toISOString()} | Appointment ${appointmentNo} with ${doctorName} on ${new Date(date).toISOString().slice(0, 10)} at ${timeSlot}`
      );

      // Simulate asynchronous SMS gateway latency (2 seconds)
      await delay(2000);

      console.log(
        `[REMINDER] done  | ${new Date().toISOString()} | SMS reminder sent for ${appointmentNo}`
      );
    } catch (err) {
      console.error('[REMINDER] error | Failed to process SMS reminder:', err.message);
    }
  });
};

registerReminderListener();

module.exports = registerReminderListener;
