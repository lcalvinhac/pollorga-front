import { useEffect, useState } from "react"
import { Button } from "./ui/button"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./ui/dialog"
import { cn } from "@/lib/utils";
import { motion, useMotionValue, useTransform } from "framer-motion";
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

    const currentTime = value ? value : "";
    const [internalTime, setInternalTime] = useState(currentTime);

    useEffect(() => {
        setInternalTime(currentTime)
    }, [value])
    const [isOpen, setIsOpen] = useState(false);

    // Parallax effect
    const y = useMotionValue(0);
    const opacity = useTransform(y, [-100, 0, 100], [0.3, 1, 0.3]);
    const scale = useTransform(y, [-100, 0, 100], [0.1, 1, 0.1]);

    return (
        <div className="flex flex-col items-center justify-center">
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
                <DialogTrigger asChild>
                        <Button variant={"outline"} className="w-full bg-white font-normal justify-start">
                            {value || (
                                <div className="flex gap-2 items-center">
                                    <Clock size={18}/>
                                    Choisir une heure...
                                </div>

                            )}
                        </Button>
                </DialogTrigger>

                <DialogContent className="flex items-center justify-center shadow-xl">
                    <DialogTitle hidden/>
                    <div className="w-1/2 h-full flex flex-col items-center justify-center relative">
                        <div className="absolute top-0 w-full h-2/5 bg-gradient-to-b from-backgroundLight to-transparent pointer-events-none"/>
                        <div className="absolute bottom-0 w-full h-2/5 bg-gradient-to-t from-backgroundLight to-transparent pointer-events-none"/>

                        <div className="overflow-y-auto h-80 w-full flex flex-col items-center no-scrollbar snap-y snap-mandatory">
                            {times.map((time, index) => (
                                <motion.div
                                    key={index}
                                    className={cn(
                                        "text-4xl py-3 transition-all duration-200 snap-center cursor-pointer",
                                    )}
                                    style={{ opacity, scale }}
                                    onClick={() => {
                                        onChange(time);
                                        setIsOpen(false);
                                    }}
                                >
                                    {time}
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    )
}

export default TimePicker;