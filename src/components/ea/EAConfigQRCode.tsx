
import React from 'react';
import { Button } from "@/components/ui/button";
import { CopyIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface EAConfigQRCodeProps {
    syncKey: string;
    backendUrl: string;
}

export function EAConfigQRCode({ syncKey, backendUrl }: EAConfigQRCodeProps) {
    const { toast } = useToast();

    // Construct a configuration string or JSON
    const configData = JSON.stringify({
        syncKey,
        url: backendUrl
    });

    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(configData)}`;

    const copyConfig = () => {
        navigator.clipboard.writeText(configData);
        toast({ title: "Configuration Copied", description: "Config JSON copied to clipboard" });
    };

    return (
        <div className="flex flex-col items-center space-y-3 p-3 border rounded-lg bg-white/5">
            <div className="bg-white p-1.5 rounded-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qrUrl} alt="EA Configuration QR Code" className="w-32 h-32" />
            </div>

            <div className="text-center space-y-1">
                <p className="text-xs font-medium">Scan to Configure Mobile App</p>
                <p className="text-[10px] text-muted-foreground max-w-[180px] mx-auto">
                    Use this to quickly set up the companion mobile app (if available).
                </p>
            </div>

            <Button variant="outline" size="sm" onClick={copyConfig} className="w-full h-8 text-xs">
                <CopyIcon className="w-3 h-3 mr-2" />
                Copy Config JSON
            </Button>
        </div>
    );
}
