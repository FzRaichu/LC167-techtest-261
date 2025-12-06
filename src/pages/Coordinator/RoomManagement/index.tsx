import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import Navbar from "../../../components/Navbar";
import "./RoomManagement.css";

type RoomTransaction = {
  transaction_id: number;
  room_number: string;
  room_capacity: number;
  subject_code: string;
  subject_name: string;
  exam_date: string;
  start_time: string;
  end_time: string;
  campus: string;
  status: string;
};

type TimeSlot = {
  hour: number;
  label: string;
};

const TIME_SLOTS: TimeSlot[] = [
  { hour: 7, label: "07:00" },
  { hour: 8, label: "08:00" },
  { hour: 9, label: "09:00" },
  { hour: 10, label: "10:00" },
  { hour: 11, label: "11:00" },
  { hour: 12, label: "12:00" },
  { hour: 13, label: "13:00" },
  { hour: 14, label: "14:00" },
  { hour: 15, label: "15:00" },
  { hour: 16, label: "16:00" },
  { hour: 17, label: "17:00" },
  { hour: 18, label: "18:00" },
  { hour: 19, label: "19:00" },
  { hour: 20, label: "20:00" },
];

export default function CoordinatorRoomManagement() {
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedRooms, setSelectedRooms] = useState<string[]>([]);
  const [availableRooms, setAvailableRooms] = useState<string[]>([]);
  const [transactions, setTransactions] = useState<RoomTransaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tooltipData, setTooltipData] = useState<{
    visible: boolean;
    x: number;
    y: number;
    transaction: RoomTransaction | null;
  }>({
    visible: false,
    x: 0,
    y: 0,
    transaction: null,
  });

  useEffect(() => {
    loadAvailableRooms();
  }, []);

  useEffect(() => {
    if (selectedDate) {
      loadRoomTransactions();
    }
  }, [selectedDate]);

  const loadAvailableRooms = async () => {
    try {
      const rooms = await invoke<string[]>("get_all_room_numbers");
      setAvailableRooms(rooms.sort());
    } catch (err: any) {
      console.error("Error loading rooms:", err);
      setError(err.toString());
    }
  };

  const loadRoomTransactions = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const roomFilter = selectedRooms.length > 0 ? null : null;
      
      const result = await invoke<RoomTransaction[]>("get_room_transactions_by_date", {
        examDate: selectedDate,
        roomNumber: roomFilter,
      });
      
      setTransactions(result);
    } catch (err: any) {
      console.error("Error loading transactions:", err);
      setError(err.toString());
    } finally {
      setLoading(false);
    }
  };

  const handleRoomToggle = (roomNumber: string) => {
    setSelectedRooms((prev) => {
      if (prev.includes(roomNumber)) {
        return prev.filter((r) => r !== roomNumber);
      } else {
        return [...prev, roomNumber];
      }
    });
  };

  const handleSelectAllRooms = () => {
    if (selectedRooms.length === availableRooms.length) {
      setSelectedRooms([]);
    } else {
      setSelectedRooms([...availableRooms]);
    }
  };

  const getTransactionsForRoomAndTime = (roomNumber: string, hour: number): RoomTransaction[] => {
    return transactions.filter((tx) => {
      if (tx.room_number !== roomNumber) return false;

      const startHour = parseInt(tx.start_time.split(":")[0]);
      const endHour = parseInt(tx.end_time.split(":")[0]);
      const endMinute = parseInt(tx.end_time.split(":")[1]);

      if (hour === startHour) {
        return true;
      } else if (hour === endHour) {
        return endMinute > 0;
      } else if (hour > startHour && hour < endHour) {
        return true;
      }
      
      return false;
    });
  };

  const getCellColor = (roomNumber: string, hour: number): string => {
    const txs = getTransactionsForRoomAndTime(roomNumber, hour);
    if (txs.length > 0) {
      return "occupied";
    }
    return "available";
  };

  const handleMouseEnter = (e: React.MouseEvent, roomNumber: string, hour: number) => {
    const txs = getTransactionsForRoomAndTime(roomNumber, hour);
    if (txs.length > 0) {
      const rect = (e.target as HTMLElement).getBoundingClientRect();
      setTooltipData({
        visible: true,
        x: rect.left + rect.width / 2,
        y: rect.top - 10,
        transaction: txs[0],
      });
    }
  };

  const handleMouseLeave = () => {
    setTooltipData({
      visible: false,
      x: 0,
      y: 0,
      transaction: null,
    });
  };

  const displayRooms = selectedRooms.length > 0 
    ? availableRooms.filter(room => selectedRooms.includes(room))
    : availableRooms;
  const roomsWithTransactions = [...new Set(transactions.map(tx => tx.room_number))];
  const finalDisplayRooms = displayRooms.filter(room => roomsWithTransactions.includes(room));

  return (
    <div className="page-container">
      <Navbar />
      <div className="content-container">
        <div className="header-section">
          <h1 className="page-title">Room Management</h1>
          <p className="page-description">
            View room schedules and availability for specific dates
          </p>
        </div>

        <div className="filters-section">
          <div className="filter-group">
            <label htmlFor="date">Select Date</label>
            <input
              type="date"
              id="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>
        </div>

        <div className="filters-section">
          <div className="filter-group room-selector">
            <label>Select Rooms (optional)</label>
            <div className="room-checkboxes">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={selectedRooms.length === availableRooms.length}
                  onChange={handleSelectAllRooms}
                />
                <span>Select All</span>
              </label>
              {availableRooms.map((room) => (
                <label key={room} className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={selectedRooms.includes(room)}
                    onChange={() => handleRoomToggle(room)}
                  />
                  <span>{room}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="legend-section">
          <h3>Legend</h3>
          <div className="legend-items">
            <div className="legend-item">
              <div className="legend-color available"></div>
              <span>Available</span>
            </div>
            <div className="legend-item">
              <div className="legend-color occupied"></div>
              <span>Exam Scheduled</span>
            </div>
          </div>
        </div>

        {loading && <div className="loading">Loading room schedules...</div>}
        {error && <div className="error-message">{error}</div>}

        {!loading && !error && selectedDate && (
          <div className="table-container">
            {finalDisplayRooms.length === 0 ? (
              <div className="no-data">
                No room transactions found for the selected date and rooms.
              </div>
            ) : (
              <div className="schedule-table-wrapper">
                <table className="schedule-table">
                  <thead>
                    <tr>
                      <th className="room-header">Room / Time</th>
                      {TIME_SLOTS.map((slot, index) => (
                        <th key={slot.hour} className="time-header">
                          {slot.label}
                          {index < TIME_SLOTS.length - 1 && (
                            <span className="time-range">-{TIME_SLOTS[index + 1].label}</span>
                          )}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {finalDisplayRooms.map((room) => {
                      const roomTx = transactions.find(tx => tx.room_number === room);
                      return (
                        <tr key={room}>
                          <td className="room-cell">
                            <div className="room-info">
                              <div className="room-number">{room}</div>
                              {roomTx && (
                                <div className="room-capacity">
                                  Capacity: {roomTx.room_capacity}
                                </div>
                              )}
                            </div>
                          </td>
                          {TIME_SLOTS.map((slot) => {
                            const cellClass = getCellColor(room, slot.hour);
                            return (
                              <td
                                key={slot.hour}
                                className={`time-cell ${cellClass}`}
                                onMouseEnter={(e) => handleMouseEnter(e, room, slot.hour)}
                                onMouseLeave={handleMouseLeave}
                              ></td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {!selectedDate && !loading && (
          <div className="no-data">
            Please select a date to view room schedules.
          </div>
        )}

        {tooltipData.visible && tooltipData.transaction && (
          <div
            className="tooltip"
            style={{
              left: `${tooltipData.x}px`,
              top: `${tooltipData.y}px`,
            }}
          >
            <div className="tooltip-content">
              <div className="tooltip-row">
                <strong>Subject:</strong> {tooltipData.transaction.subject_code} - {tooltipData.transaction.subject_name}
              </div>
              <div className="tooltip-row">
                <strong>Time:</strong> {tooltipData.transaction.start_time} - {tooltipData.transaction.end_time}
              </div>
              <div className="tooltip-row">
                <strong>Room:</strong> {tooltipData.transaction.room_number}
              </div>
              <div className="tooltip-row">
                <strong>Campus:</strong> {tooltipData.transaction.campus}
              </div>
              <div className="tooltip-row">
                <strong>Status:</strong> {tooltipData.transaction.status}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
