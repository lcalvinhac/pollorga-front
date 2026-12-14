import { useState } from "react"
import { Button } from "./ui/button"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./ui/dialog"
import { Clock } from "lucide-react";

interface TimePickerProps {
    onChange: (time: string) => void;
    value?: string;
}

const times = Array.from({ length: (20 - 8) * 4 + 1 }, (_, i) => {
    const hours = Math.floor(i / 4) + 8;
    const minutes = (i % 4) * 15;
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  });

const TimePicker = ({
    value,
    onChange
}: TimePickerProps) => {

    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className="flex flex-col items-center justify-center">
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
                <DialogTrigger asChild>
                        <Button variant={"outline"} className="w-full font-normal justify-start">
                            {value || (
                                <div className="flex gap-2 items-center">
                                    <Clock size={18}/>
                                    Choisir une heure...
                                </div>

                            )}
                        </Button>
                </DialogTrigger>

                <DialogContent className="flex items-center justify-center shadow-xl">
                    <DialogTitle className="sr-only">Choisir une heure</DialogTitle>
                    <div className="w-1/2 h-full flex flex-col items-center justify-center relative">
                        <div className="absolute top-0 w-full h-2/5 bg-gradient-to-b from-backgroundLight to-transparent pointer-events-none"/>
                        <div className="absolute bottom-0 w-full h-2/5 bg-gradient-to-t from-backgroundLight to-transparent pointer-events-none"/>

                        <div className="overflow-y-auto h-80 w-full flex flex-col items-center no-scrollbar snap-y snap-mandatory">
                            {times.map((time, index) => (
                                <button
                                    type="button"
                                    key={index}
                                    className="text-4xl py-3 px-4 rounded-md transition-all duration-200 snap-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    onClick={() => {
                                        onChange(time);
                                        setIsOpen(false);
                                    }}
                                >
                                    {time}
                                </button>
                            ))}
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    )
}

export default TimePicker;