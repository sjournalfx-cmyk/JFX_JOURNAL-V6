
'use client';
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Stage, Layer, Rect, Circle, Image as KonvaImage, Transformer, Line, Arrow, Text } from 'react-konva';
import { useSupabase } from '@/lib/supabase/provider';
import { AnnotationData } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import Konva from 'konva';

import imageCompression from 'browser-image-compression';


interface AnnotationCanvasProps {
  tool: string;
  scale: number;
  setScale: (scale: number) => void;
  isPanMode: boolean;
  onToolChange?: (tool: string) => void;
  onUndo?: React.MutableRefObject<(() => void) | undefined>;
  onRedo?: React.MutableRefObject<(() => void) | undefined>;
  onHistoryChange?: (canUndo: boolean, canRedo: boolean) => void;
  onSaveRef?: React.MutableRefObject<(() => Omit<AnnotationData, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'name'>) | undefined>;
  onLoadRef?: React.MutableRefObject<((data: AnnotationData) => void) | undefined>;
  onClearRef?: React.MutableRefObject<(() => void) | undefined>;
  onExportRef?: React.MutableRefObject<(() => void) | undefined>;
  onDeleteRef?: React.MutableRefObject<(() => void) | undefined>;
  onChangeColorRef?: React.MutableRefObject<((newColor: string) => void) | undefined>;
  onChangeSizeRef?: React.MutableRefObject<((newSize: number) => void) | undefined>;
  onSelectionChange?: (selected: boolean) => void;
  toolColor: string;
  toolSize: number;
  onCanvasUpdate?: (canvasData: any) => void;
  onFullUpdateRef?: React.MutableRefObject<((data: any) => void) | undefined>;
}

const AnnotationCanvas = ({ tool, scale, setScale, isPanMode, onToolChange, onUndo, onRedo, onHistoryChange, onSaveRef, onLoadRef, onClearRef, onExportRef, onDeleteRef, onChangeColorRef, onChangeSizeRef, onSelectionChange, toolColor, toolSize, onCanvasUpdate, onFullUpdateRef }: AnnotationCanvasProps) => {
  const { user } = useSupabase();
  const { toast } = useToast();
  const [shapes, setShapes] = useState<any[]>([]);
  const [images, setImages] = useState<any[]>([]);
  const [freehandLines, setFreehandLines] = useState<any[]>([]);
  const [arrows, setArrows] = useState<any[]>([]);
  const [lines, setLines] = useState<any[]>([]);
  const [texts, setTexts] = useState<any[]>([]);
  const isDrawing = useRef(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedShapeName, setSelectedShapeName] = useState<string | null>(null);
  const transformerRef = useRef<any>(null);
  const stageRef = useRef<any>(null);
  const [isEditingText, setIsEditingText] = useState(false);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);

  const [history, setHistory] = useState<any[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const parentRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    onSelectionChange?.(!!selectedShapeName);
  }, [selectedShapeName, onSelectionChange]);

  useEffect(() => {
    const checkSize = () => {
      if (parentRef.current) {
        setStageSize({
          width: parentRef.current.offsetWidth,
          height: parentRef.current.offsetHeight,
        });
      }
    };
    checkSize();
    window.addEventListener('resize', checkSize);
    return () => window.removeEventListener('resize', checkSize);
  }, []);

  const saveToHistory = useCallback(() => {
    const state = { shapes, images, freehandLines, arrows, lines, texts };
    onCanvasUpdate?.(state);
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(state);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [shapes, images, freehandLines, arrows, lines, texts, historyIndex, history, onCanvasUpdate]);

  useEffect(() => {
    if (historyIndex === -1 && shapes.length === 0 && images.length === 0 && freehandLines.length === 0 && arrows.length === 0 && texts.length === 0) {
      saveToHistory();
    }
  }, [historyIndex, shapes, images, freehandLines, arrows, lines, texts, saveToHistory]);


  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      const prevState = history[newIndex];
      setShapes(prevState.shapes);
      setImages(prevState.images);
      setFreehandLines(prevState.freehandLines);
      setArrows(prevState.arrows);
      setLines(prevState.lines);
      setTexts(prevState.texts);
      setHistoryIndex(newIndex);
      setSelectedShapeName(null);
      onCanvasUpdate?.(prevState);
    }
  }, [history, historyIndex, onCanvasUpdate]);

  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      const nextState = history[newIndex];
      setShapes(nextState.shapes);
      setImages(nextState.images);
      setFreehandLines(nextState.freehandLines);
      setArrows(nextState.arrows);
      setLines(nextState.lines);
      setTexts(nextState.texts);
      setHistoryIndex(newIndex);
      setSelectedShapeName(null);
      onCanvasUpdate?.(nextState);
    }
  }, [history, historyIndex, onCanvasUpdate]);

  const deleteSelected = useCallback(() => {
    if (selectedShapeName) {
      setShapes(prev => prev.filter(s => s.name !== selectedShapeName));
      setImages(prev => prev.filter(i => i.name !== selectedShapeName));
      setFreehandLines(prev => prev.filter(l => l.name !== selectedShapeName));
      setLines(prev => prev.filter(l => l.name !== selectedShapeName));
      setArrows(prev => prev.filter(a => a.name !== selectedShapeName));
      setTexts(prev => prev.filter(t => t.name !== selectedShapeName));
      setSelectedShapeName(null);
      saveToHistory();
    }
  }, [selectedShapeName, saveToHistory]);

  const changeSelectedColor = useCallback((newColor: string) => {
    if (!selectedShapeName) return;

    const updateItemColor = (item: any) => {
      if (item.name !== selectedShapeName) {
        return item;
      }
      const updatedItem = { ...item };
      if ('stroke' in item) updatedItem.stroke = newColor;
      if ('fill' in updatedItem) {
        if (item.type === 'text' || item.type === 'arrow') {
          updatedItem.fill = newColor;
        } else if (item.type !== 'long-position' && item.type !== 'short-position') {
          updatedItem.fill = `${newColor}80`; // Add transparency
        }
      }
      return updatedItem;
    };

    setShapes(prev => prev.map(updateItemColor));
    setLines(prev => prev.map(updateItemColor));
    setArrows(prev => prev.map(updateItemColor));
    setFreehandLines(prev => prev.map(updateItemColor));
    setTexts(prev => prev.map(updateItemColor));

    setTimeout(saveToHistory, 0);
  }, [selectedShapeName, saveToHistory]);

  const changeSelectedSize = useCallback((newSize: number) => {
    if (!selectedShapeName) return;

    const updateItemSize = (item: any) => {
      if (item.name !== selectedShapeName) {
        return item;
      }
      return { ...item, strokeWidth: newSize };
    };

    setShapes(prev => prev.map(updateItemSize));
    setLines(prev => prev.map(updateItemSize));
    setArrows(prev => prev.map(updateItemSize));
    setFreehandLines(prev => prev.map(updateItemSize));

    setTimeout(saveToHistory, 0);
  }, [selectedShapeName, saveToHistory]);

  useEffect(() => {
    if (onUndo) onUndo.current = undo;
    if (onRedo) onRedo.current = redo;
    if (onDeleteRef) onDeleteRef.current = deleteSelected;
    if (onChangeColorRef) onChangeColorRef.current = changeSelectedColor;
    if (onChangeSizeRef) onChangeSizeRef.current = changeSelectedSize;
  }, [undo, redo, deleteSelected, changeSelectedColor, changeSelectedSize, onUndo, onRedo, onDeleteRef, onChangeColorRef, onChangeSizeRef]);

  useEffect(() => {
    onHistoryChange?.(historyIndex > 0, historyIndex < history.length - 1);
  }, [historyIndex, history.length, onHistoryChange]);

  const [stagePos, setStagePos] = useState({ x: 0, y: 0 });

  const handleSave = useCallback(() => {
    if (!stageRef.current) throw new Error("Stage not ready");
    const serializableImages = images.map(img => ({
      name: img.name,
      src: img.src,
      x: img.x,
      y: img.y,
      width: img.width,
      height: img.height,
      rotation: img.rotation,
    }));

    return {
      shapes: shapes || [],
      images: serializableImages || [],
      freehandLines: freehandLines || [],
      arrows: arrows || [],
      lines: lines || [],
      texts: texts || [],
      positions: [], // Ensure this is always defined
      stagePos: stageRef.current.position() || { x: 0, y: 0 },
      scale: stageRef.current.scaleX() || 1,
    };
  }, [shapes, images, freehandLines, arrows, lines, texts]);

  const handleLoad = useCallback((data: AnnotationData) => {
    setShapes(data.shapes || []);

    const loadedImages = data.images ? data.images.map(imgData => {
      const image = new window.Image();
      image.src = imgData.src;
      return { ...imgData, image };
    }) : [];
    setImages(loadedImages);

    setFreehandLines(data.freehandLines || []);
    setArrows(data.arrows || []);
    setLines(data.lines || []);
    setTexts(data.texts || []);
    setStagePos(data.stagePos || { x: 0, y: 0 });
    setScale(data.scale || 1);

    const state = {
      shapes: data.shapes || [],
      images: loadedImages,
      freehandLines: data.freehandLines || [],
      arrows: data.arrows || [],
      lines: data.lines || [],
      texts: data.texts || [],
    };
    setHistory([state]);
    setHistoryIndex(0);

  }, [setScale]);

  const handleFullUpdate = useCallback((data: any) => {
    if (!data) return;
    setShapes(data.shapes || []);
    const loadedImages = data.images ? data.images.map((imgData: any) => {
      const image = new window.Image();
      image.src = imgData.src;
      return { ...imgData, image };
    }) : [];
    setImages(loadedImages);
    setFreehandLines(data.freehandLines || []);
    setArrows(data.arrows || []);
    setLines(data.lines || []);
    setTexts(data.texts || []);
  }, []);

  if (onFullUpdateRef) {
    onFullUpdateRef.current = handleFullUpdate;
  }

  const handleClear = useCallback(() => {
    setShapes([]);
    setImages([]);
    setFreehandLines([]);
    setArrows([]);
    setLines([]);
    setTexts([]);
    setHistory([]);
    setHistoryIndex(-1);
    setSelectedShapeName(null);
    saveToHistory();
  }, [saveToHistory]);


  const handleExport = useCallback(() => {
    if (stageRef.current) {
      const uri = stageRef.current.toDataURL({ pixelRatio: 2 });
      const link = document.createElement('a');
      link.download = 'annotation.png';
      link.href = uri;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast({ title: 'Exported!', description: 'Your annotation has been downloaded as a PNG.' });
    }
  }, [toast]);

  useEffect(() => {
    if (onSaveRef) onSaveRef.current = handleSave;
    if (onLoadRef) onLoadRef.current = handleLoad;
    if (onClearRef) onClearRef.current = handleClear;
    if (onExportRef) onExportRef.current = handleExport;
  }, [handleSave, handleLoad, handleClear, handleExport, onSaveRef, onLoadRef, onClearRef, onExportRef]);

  useEffect(() => {
    if (tool === 'image') {
      fileInputRef.current?.click();
    }
  }, [tool]);

  useEffect(() => {
    const tr = transformerRef.current;
    if (tr) {
      const stage = stageRef.current;
      const selectedNode = selectedShapeName ? stage.findOne('.' + selectedShapeName) : null;

      if (selectedNode) {
        tr.nodes([selectedNode]);
      } else {
        tr.nodes([]);
      }
      tr.getLayer()?.batchDraw();
    }
  }, [selectedShapeName]);


  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditingText) return;

      const key = e.key.toLowerCase();

      if ((e.ctrlKey || e.metaKey)) {
        if (key === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
        if (key === 'y') { e.preventDefault(); redo(); }
        return;
      }

      if (key === 'delete' || key === 'backspace') {
        deleteSelected();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isEditingText, deleteSelected, undo, redo]);


  const getRelativePointerPosition = (stage: Konva.Stage | null) => {
    if (!stage) return null;
    return stage.getRelativePointerPosition();
  };

  const handleMouseDown = (e: any) => {
    if (e.target.getParent() instanceof Konva.Transformer) {
      return;
    }

    const clickedOnEmpty = e.target === e.target.getStage();
    if (clickedOnEmpty) {
      setSelectedShapeName(null);
      if (isEditingText) {
        setIsEditingText(false);
        setEditingTextId(null);
      }
    } else if (tool === 'select' && e.target.getClassName() !== 'Stage') {
      setSelectedShapeName(e.target.name());
    }

    if (isEditingText || tool === 'select' || tool === 'pan') return;

    const stage = e.target.getStage();
    const point = getRelativePointerPosition(stage);
    if (!point) return;

    const baseProps = {
      x: point.x,
      y: point.y,
      stroke: toolColor,
      strokeWidth: toolSize,
    };

    isDrawing.current = true;

    if (tool === 'rect') {
      const newShape = {
        ...baseProps,
        name: `shape-${shapes.length + 1}`, width: 0, height: 0, type: tool,
        fill: toolColor + '80',
      };
      setShapes(prev => [...prev, newShape]);
    } else if (tool === 'circle') {
      const newShape = {
        ...baseProps,
        name: `shape-${shapes.length + 1}`, radius: 0, type: tool,
        fill: toolColor + '80',
      };
      setShapes(prev => [...prev, newShape]);
    } else if (tool === 'pen') {
      setFreehandLines(prev => [...prev, { ...baseProps, name: `freehand-${freehandLines.length + 1}`, points: [point.x, point.y] }]);
    } else if (tool === 'arrow') {
      setArrows(prev => [...prev, { ...baseProps, name: `arrow-${arrows.length + 1}`, points: [point.x, point.y, point.x, point.y], pointerLength: 10, pointerWidth: 10, fill: toolColor }]);
    } else if (tool === 'line') {
      setLines(prev => [...prev, { ...baseProps, name: `line-${lines.length + 1}`, points: [point.x, point.y, point.x, point.y] }]);
    } else if (tool === 'text') {
      const newText = { ...baseProps, name: `text-${texts.length + 1}`, text: 'Click to edit', fontSize: 16, fill: toolColor, type: 'text' };
      setTexts(prev => [...prev, newText]);
      setEditingTextId(newText.name);
      setIsEditingText(true);
    }
  };

  const handleMouseMove = (e: any) => {
    if (!isDrawing.current || isEditingText || tool === 'select' || tool === 'pan') return;

    const stage = e.target.getStage();
    const point = getRelativePointerPosition(stage);
    if (!point) return;

    if (tool === 'rect') {
      setShapes(prev => {
        const lastShape = prev[prev.length - 1];
        if (!lastShape) return prev;
        lastShape.width = point.x - lastShape.x;
        lastShape.height = point.y - lastShape.y;
        return [...prev.slice(0, prev.length - 1), lastShape];
      });
    } else if (tool === 'circle') {
      setShapes(prev => {
        const lastShape = prev[prev.length - 1];
        if (!lastShape) return prev;
        lastShape.radius = Math.sqrt(Math.pow(point.x - lastShape.x, 2) + Math.pow(point.y - lastShape.y, 2));
        return [...prev.slice(0, prev.length - 1), lastShape];
      });
    } else if (tool === 'pen') {
      setFreehandLines(prev => {
        const lastLine = prev[prev.length - 1];
        if (!lastLine) return prev;
        lastLine.points = lastLine.points.concat([point.x, point.y]);
        return [...prev.slice(0, prev.length - 1), lastLine];
      });
    } else if (tool === 'arrow') {
      setArrows(prev => {
        const lastArrow = prev[prev.length - 1];
        if (!lastArrow) return prev;
        lastArrow.points = [lastArrow.points[0], lastArrow.points[1], point.x, point.y];
        return [...prev.slice(0, prev.length - 1), lastArrow];
      });
    } else if (tool === 'line') {
      setLines(prev => {
        const lastLine = prev[prev.length - 1];
        if (!lastLine) return prev;
        lastLine.points = [lastLine.points[0], lastLine.points[1], point.x, point.y];
        return [...prev.slice(0, prev.length - 1), lastLine];
      });
    }
  };

  const handleMouseUp = () => {
    if (isDrawing.current) {
      isDrawing.current = false;

      if (tool !== 'pan' && tool !== 'select') {
        saveToHistory();
        onToolChange?.('select');
      }
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && user) {
      if (!file.type.startsWith('image/')) {
        toast({ variant: 'destructive', title: 'Invalid File', description: 'Please select an image file.' });
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast({ variant: 'destructive', title: 'File Too Large', description: 'Image file size must be less than 10MB.' });
        return;
      }

      try {
        const options = {
          maxSizeMB: 1,
          maxWidthOrHeight: 1920,
          useWebWorker: true,
        };
        const compressedFile = await imageCompression(file, options);
        const reader = new FileReader();
        reader.readAsDataURL(compressedFile);
        reader.onload = () => {
          const dataUrl = reader.result as string;
          const image = new window.Image();
          image.src = dataUrl;
          image.onload = () => {
            const newImage = {
              name: `image-${images.length}`,
              image,
              src: dataUrl,
              x: 50,
              y: 50,
              width: image.width / 2,
              height: image.height / 2,
              rotation: 0,
            };
            setImages(prev => [...prev, newImage]);
            saveToHistory();
            toast({ title: 'Image Added', description: 'The image has been added to the canvas.' });
          };
        };
      } catch (error) {
        toast({ variant: 'destructive', title: 'Error', description: 'Failed to process image.' });
      }
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
    onToolChange?.('select');
  };


  const handleDragEnd = (e: any, name: string) => {
    const node = e.target;
    const newPos = { x: node.x(), y: node.y() };

    setShapes(prev => prev.map(s => s.name === name ? { ...s, ...newPos } : s));
    setImages(prev => prev.map(i => i.name === name ? { ...i, ...newPos } : i));
    setTexts(prev => prev.map(t => t.name === name ? { ...t, ...newPos } : t));
    setFreehandLines(prev => prev.map(l => l.name === name ? { ...l, ...newPos } : l));
    setLines(prev => prev.map(l => l.name === name ? { ...l, ...newPos } : l));
    setArrows(prev => prev.map(a => a.name === name ? { ...a, ...newPos } : a));

    saveToHistory();
  };

  const handleTransformEnd = (e: any) => {
    const node = e.target;
    const name = node.name();
    const scaleX = node.scaleX();
    const scaleY = node.scaleY();
    const rotation = node.rotation();

    node.scaleX(1);
    node.scaleY(1);

    const findAndUpdate = (items: any[], setFn: Function) => {
      const item = items.find(i => i.name === name);
      if (item) {
        setFn(items.map(i => {
          if (i.name === name) {
            if (i.type === 'text') {
              return { ...i, x: node.x(), y: node.y(), fontSize: Math.max(5, (i.fontSize || 16) * scaleX), rotation };
            }
            if (i.type === 'circle') {
              return { ...i, x: node.x(), y: node.y(), radius: Math.max(5, (i.radius || 0) * Math.max(scaleX, scaleY)), rotation };
            }
            // For rect and image
            return { ...i, x: node.x(), y: node.y(), width: Math.max(5, i.width * scaleX), height: Math.max(5, i.height * scaleY), rotation };
          }
          return i;
        }));
        return true;
      }
      return false;
    };

    if (findAndUpdate(shapes, setShapes)) { }
    else if (findAndUpdate(images, setImages)) { }
    else if (findAndUpdate(texts, setTexts)) { }

    saveToHistory();
  };

  const handleWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    const stage = stageRef.current;
    if (!stage) return;
    const oldScale = stage.scaleX();
    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const mousePointTo = {
      x: (pointer.x - stage.x()) / oldScale,
      y: (pointer.y - stage.y()) / oldScale,
    };

    const scaleBy = 1.05;
    const newScale = e.evt.deltaY > 0 ? oldScale / scaleBy : oldScale * scaleBy;
    setScale(newScale);

    const newPos = {
      x: pointer.x - mousePointTo.x * newScale,
      y: pointer.y - mousePointTo.y * newScale,
    };
    setStagePos(newPos);
  };

  const renderShape = (shape: any) => {
    const key = shape.name;
    const commonProps = {
      name: shape.name,
      x: shape.x,
      y: shape.y,
      draggable: tool === 'select',
      onClick: () => {
        if (tool === 'select') {
          setSelectedShapeName(shape.name);
        }
      },
      onTap: () => {
        if (tool === 'select') {
          setSelectedShapeName(shape.name);
        }
      },
      onDragEnd: (e: any) => handleDragEnd(e, shape.name),
      onTransformEnd: handleTransformEnd,
    };

    if (shape.type === 'rect') {
      return <Rect {...commonProps} key={key} width={shape.width} height={shape.height} fill={shape.fill} stroke={shape.stroke} strokeWidth={shape.strokeWidth} />;
    }
    if (shape.type === 'circle') {
      return <Circle {...commonProps} key={key} radius={shape.radius} fill={shape.fill} stroke={shape.stroke} strokeWidth={shape.strokeWidth} />;
    }
    return null;
  };

  const editingText = texts.find(t => t.name === editingTextId);

  return (
    <div className="h-full w-full" ref={parentRef}>
      <input type="file" ref={fileInputRef} onChange={handleFileChange} style={{ display: 'none' }} accept="image/*" />
      {isEditingText && editingText && (
        <textarea
          style={{
            position: 'absolute',
            top: editingText.y * scale + stagePos.y,
            left: editingText.x * scale + stagePos.x,
            border: '1px dashed hsl(var(--primary))',
            padding: '4px',
            margin: 0,
            background: 'transparent',
            outline: 'none',
            resize: 'none',
            color: editingText.fill,
            fontSize: editingText.fontSize * scale,
            fontFamily: 'sans-serif',
            lineHeight: 1.2,
            width: 'auto',
            height: 'auto',
            minWidth: '20px',
            transformOrigin: 'top left',
            zIndex: 1000,
          }}
          value={editingText.text || ''}
          onChange={(e) => {
            setTexts(texts.map(t => t.name === editingTextId ? { ...t, text: e.target.value } : t));
            e.target.style.height = 'auto';
            e.target.style.height = e.target.scrollHeight + 'px';
          }}
          onKeyDown={(e) => { if ((e.key === 'Enter' && !e.shiftKey) || e.key === 'Escape') { e.preventDefault(); setIsEditingText(false); setEditingTextId(null); saveToHistory(); } }}
          onBlur={() => { setIsEditingText(false); setEditingTextId(null); saveToHistory(); }}
          autoFocus
        />
      )}
      <Stage
        width={stageSize.width}
        height={stageSize.height}
        onMouseDown={handleMouseDown}
        onMousemove={handleMouseMove}
        onMouseup={handleMouseUp}
        onWheel={handleWheel}
        scaleX={scale}
        scaleY={scale}
        x={stagePos.x}
        y={stagePos.y}
        ref={stageRef}
        draggable={isPanMode}
        className={cn({
          'cursor-grab': isPanMode,
          'cursor-crosshair': tool !== 'select' && tool !== 'pan'
        })}
      >
        <Layer>
          {images.map(img => (
            <KonvaImage
              key={img.name}
              name={img.name}
              image={img.image}
              x={img.x}
              y={img.y}
              width={img.width}
              height={img.height}
              rotation={img.rotation}
              draggable={tool === 'select'}
              onClick={() => { if (tool === 'select') setSelectedShapeName(img.name); }}
              onTap={() => { if (tool === 'select') setSelectedShapeName(img.name); }}
              onDragEnd={(e) => handleDragEnd(e, img.name)}
              onTransformEnd={handleTransformEnd}
            />
          ))}
          {shapes.map(renderShape)}
          {freehandLines.map((line, i) => (
            <Line
              key={i}
              name={line.name}
              points={line.points}
              stroke={line.stroke}
              strokeWidth={line.strokeWidth}
              tension={0.5}
              lineCap="round"
              lineJoin="round"
              draggable={tool === 'select'}
              onClick={() => { if (tool === 'select') setSelectedShapeName(line.name); }}
              onTap={() => { if (tool === 'select') setSelectedShapeName(line.name); }}
            />
          ))}
          {arrows.map((arrow, i) => (
            <Arrow
              key={i}
              name={arrow.name}
              points={arrow.points}
              stroke={arrow.stroke}
              strokeWidth={arrow.strokeWidth}
              fill={arrow.fill}
              pointerLength={arrow.pointerLength}
              pointerWidth={arrow.pointerWidth}
              draggable={tool === 'select'}
              onClick={() => { if (tool === 'select') setSelectedShapeName(arrow.name); }}
              onTap={() => { if (tool === 'select') setSelectedShapeName(arrow.name); }}
            />
          ))}
          {lines.map((line, i) => (
            <Line
              key={i}
              name={line.name}
              points={line.points}
              stroke={line.stroke}
              strokeWidth={line.strokeWidth}
              lineCap="round"
              lineJoin="round"
              draggable={tool === 'select'}
              onClick={() => { if (tool === 'select') setSelectedShapeName(line.name); }}
              onTap={() => { if (tool === 'select') setSelectedShapeName(line.name); }}
            />
          ))}
          {texts.map((text, i) => (
            <Text
              key={i}
              name={text.name}
              text={text.text}
              x={text.x}
              y={text.y}
              fontSize={text.fontSize}
              fill={text.fill}
              draggable={tool === 'select'}
              onClick={() => { if (tool === 'select') setSelectedShapeName(text.name); }}
              onTap={() => { if (tool === 'select') setSelectedShapeName(text.name); }}
              onDblClick={() => {
                setIsEditingText(true);
                setEditingTextId(text.name);
              }}
              onDblTap={() => {
                setIsEditingText(true);
                setEditingTextId(text.name);
              }}
            />
          ))}
          <Transformer
            ref={transformerRef}
            boundBoxFunc={(oldBox, newBox) => {
              if (newBox.width < 5 || newBox.height < 5) {
                return oldBox;
              }
              return newBox;
            }}
          />
        </Layer>
      </Stage>
    </div>
  );
};

export default AnnotationCanvas;
