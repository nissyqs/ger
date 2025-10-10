'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

// 游戏常量
const GRID_SIZE = 20;
const CELL_SIZE = 20; // 像素单位（在桌面端）
const INITIAL_SPEED = 150; // 毫秒
const MIN_SPEED = 50; // 最小间隔，越小越快

// 方向
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

// 位置坐标
interface Position {
  x: number;
  y: number;
};

export default function SnakeGame() {
  // 游戏状态
  const [snake, setSnake] = useState<Position[]>([{ x: 10, y: 10 }]);
  const [food, setFood] = useState<Position>({ x: 5, y: 5 });
  const [direction, setDirection] = useState<Direction>('RIGHT');
  const [gameOver, setGameOver] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [score, setScore] = useState(0);
  const [speed, setSpeed] = useState(INITIAL_SPEED);
  const [isMobile, setIsMobile] = useState(false);

  const directionRef = useRef(direction);
  const gameOverRef = useRef(gameOver);
  const isPausedRef = useRef(isPaused);

  // 检测是否为移动设备
  useEffect(() => {
    const checkIfMobile = () => {
      setIsMobile(/iPhone|iPad|iPod|Android/i.test(navigator.userAgent));
    };
    checkIfMobile();
    window.addEventListener('resize', checkIfMobile);
    return () => window.removeEventListener('resize', checkIfMobile);
  }, []);

  // 初始化游戏
  const initGame = useCallback(() => {
    setSnake([{ x: 10, y: 10 }]);
    setFood(generateFood());
    setDirection('RIGHT');
    directionRef.current = 'RIGHT';
    setGameOver(false);
    gameOverRef.current = false;
    setIsPaused(false);
    isPausedRef.current = false;
    setScore(0);
    setSpeed(INITIAL_SPEED);
  }, []);

  // 生成食物位置
  const generateFood = (): Position => {
    let newFood: Position;
    do {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // 确保食物不在蛇身上
    } while (snake.some(segment => segment.x === newFood.x && segment.y === newFood.y));
    
    return newFood;
  };

  // 处理键盘输入
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameOverRef.current) return;

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (directionRef.current !== 'DOWN') {
            setDirection('UP');
            directionRef.current = 'UP';
          }
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (directionRef.current !== 'UP') {
            setDirection('DOWN');
            directionRef.current = 'DOWN';
          }
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (directionRef.current !== 'RIGHT') {
            setDirection('LEFT');
            directionRef.current = 'LEFT';
          }
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (directionRef.current !== 'LEFT') {
            setDirection('RIGHT');
            directionRef.current = 'RIGHT';
          }
          break;
        case ' ':
          // 空格键暂停/继续
          togglePause();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // 更新方向引用
  useEffect(() => {
    directionRef.current = direction;
  }, [direction]);

  // 更新游戏结束引用
  useEffect(() => {
    gameOverRef.current = gameOver;
  }, [gameOver]);

  // 更新暂停状态引用
  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  // 游戏主循环
  useEffect(() => {
    if (gameOver || isPaused) return;

    const moveSnake = () => {
      setSnake(prevSnake => {
        const head = { ...prevSnake[0] };

        // 根据方向移动头部
        switch (directionRef.current) {
          case 'UP':
            head.y -= 1;
            break;
          case 'DOWN':
            head.y += 1;
            break;
          case 'LEFT':
            head.x -= 1;
            break;
          case 'RIGHT':
            head.x += 1;
            break;
        }

        // 检查碰撞边界
        if (
          head.x < 0 || 
          head.x >= GRID_SIZE || 
          head.y < 0 || 
          head.y >= GRID_SIZE
        ) {
          setGameOver(true);
          gameOverRef.current = true;
          return prevSnake;
        }

        // 检查碰撞自己
        if (prevSnake.some((segment, index) => index > 0 && segment.x === head.x && segment.y === head.y)) {
          setGameOver(true);
          gameOverRef.current = true;
          return prevSnake;
        }

        const newSnake = [head, ...prevSnake];
        
        // 检查是否吃到食物
        if (head.x === food.x && head.y === food.y) {
          // 生成新食物
          setFood(generateFood());
          // 更新分数
          const newScore = score + 10;
          setScore(newScore);
          
          // 随着分数增加，提高速度（但不低于最小速度）
          if (speed > MIN_SPEED && newScore % 50 === 0) {
            setSpeed(prev => Math.max(MIN_SPEED, prev - 10));
          }
        } else {
          // 没吃到食物，移除尾部
          newSnake.pop();
        }

        return newSnake;
      });
    };

    const gameInterval = setInterval(moveSnake, speed);
    return () => clearInterval(gameInterval);
  }, [food, gameOver, isPaused, score, speed]);

  // 切换暂停状态
  const togglePause = () => {
    if (gameOver) return;
    setIsPaused(prev => {
      isPausedRef.current = !prev;
      return !prev;
    });
  };

  // 处理触摸控制
  const handleSwipe = (startX: number, startY: number, endX: number, endY: number) => {
    if (gameOver || isPaused) return;

    const dx = endX - startX;
    const dy = endY - startY;
    
    // 确定主要滑动方向
    if (Math.abs(dx) > Math.abs(dy)) {
      // 水平滑动
      if (dx > 0 && directionRef.current !== 'LEFT') {
        setDirection('RIGHT');
        directionRef.current = 'RIGHT';
      } else if (dx < 0 && directionRef.current !== 'RIGHT') {
        setDirection('LEFT');
        directionRef.current = 'LEFT';
      }
    } else {
      // 垂直滑动
      if (dy > 0 && directionRef.current !== 'UP') {
        setDirection('DOWN');
        directionRef.current = 'DOWN';
      } else if (dy < 0 && directionRef.current !== 'DOWN') {
        setDirection('UP');
        directionRef.current = 'UP';
      }
    }
  };

  // 用于触摸事件处理
  const touchStartPos = useRef({ x: 0, y: 0 });

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartPos.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY
    };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const endX = e.changedTouches[0].clientX;
    const endY = e.changedTouches[0].clientY;
    
    handleSwipe(touchStartPos.current.x, touchStartPos.current.y, endX, endY);
  };

  // 渲染游戏网格
  const renderGrid = () => {
    const grid = [];
    
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const isSnake = snake.some(segment => segment.x === x && segment.y === y);
        const isHead = snake[0].x === x && snake[0].y === y;
        const isFood = food.x === x && food.y === y;
        
        let cellClass = 'border border-gray-700 ';
        
        if (isHead) {
          cellClass += 'bg-green-600 '; // 蛇头
        } else if (isSnake) {
          cellClass += 'bg-green-400 '; // 蛇身
        } else if (isFood) {
          cellClass += 'bg-red-500 rounded-full '; // 食物
        } else {
          cellClass += 'bg-gray-800 '; // 网格背景
        }
        
        grid.push(
          <div
            key={`${x}-${y}`}
            className={cellClass}
            style={{
              width: `${isMobile ? CELL_SIZE * 0.8 : CELL_SIZE}px`, // 移动端缩小格子
              height: `${isMobile ? CELL_SIZE * 0.8 : CELL_SIZE}px`, // 移动端缩小格子
            }}
          />
        );
      }
    }
    
    return grid;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 text-white flex flex-col items-center justify-center p-2 md:p-4">
      <div className="w-full max-w-4xl mx-auto">
        <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-center mb-2 text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-blue-500">
          贪吃蛇游戏
        </h1>
        
        <div className="flex flex-col sm:flex-row items-center justify-between mb-4 bg-gray-800 p-3 rounded-lg">
          <div className="text-lg md:text-xl font-semibold mb-2 sm:mb-0 text-center">
            分数: <span className="text-green-400">{score}</span>
          </div>
          
          <div className="flex flex-wrap justify-center gap-2">
            <button
              onClick={initGame}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-md transition-colors duration-200 font-medium text-sm md:text-base"
            >
              {gameOver ? '重新开始' : '新游戏'}
            </button>
            
            <button
              onClick={togglePause}
              className="px-4 py-2 bg-yellow-600 hover:bg-yellow-700 rounded-md transition-colors duration-200 font-medium text-sm md:text-base"
            >
              {isPaused ? '继续' : '暂停'}
            </button>
          </div>
        </div>
        
        {/* 游戏区域 */}
        <div className="flex justify-center">
          <div 
            className="relative grid gap-0 border-4 border-gray-700 rounded-lg overflow-hidden bg-gray-900"
            style={{
              gridTemplateColumns: `repeat(${GRID_SIZE}, ${isMobile ? CELL_SIZE * 0.8 : CELL_SIZE}px)`,
              width: `${GRID_SIZE * (isMobile ? CELL_SIZE * 0.8 : CELL_SIZE)}px`,
            }}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {renderGrid()}
            
            {/* 游戏结束遮罩 */}
            {gameOver && (
              <div className="absolute inset-0 bg-black bg-opacity-70 flex flex-col items-center justify-center rounded-lg">
                <h2 className="text-2xl md:text-3xl font-bold text-red-500 mb-2 md:mb-4">游戏结束!</h2>
                <p className="text-lg md:text-xl mb-2">最终分数: <span className="text-green-400">{score}</span></p>
                <button
                  onClick={initGame}
                  className="mt-2 md:mt-4 px-4 py-2 md:px-6 md:py-3 bg-green-600 hover:bg-green-700 rounded-md transition-colors duration-200 font-bold text-base md:text-lg"
                >
                  再玩一次
                </button>
              </div>
            )}
            
            {/* 暂停遮罩 */}
            {isPaused && !gameOver && (
              <div className="absolute inset-0 bg-black bg-opacity-60 flex items-center justify-center rounded-lg">
                <h2 className="text-2xl md:text-3xl font-bold text-yellow-400">已暂停</h2>
              </div>
            )}
          </div>
        </div>
        
        {/* 控制说明 */}
        <div className="mt-4 md:mt-8 bg-gray-800 p-3 md:p-4 rounded-lg">
          <h3 className="text-lg md:text-xl font-semibold mb-2 text-center">游戏说明</h3>
          <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 text-xs md:text-sm">
            <li className="flex items-center justify-center">
              <span className="bg-gray-700 px-2 py-1 rounded mr-2 text-xs">↑↓←→</span>
              <span>方向键</span>
            </li>
            <li className="flex items-center justify-center">
              <span className="bg-gray-700 px-2 py-1 rounded mr-2 text-xs">WASD</span>
              <span>WASD键</span>
            </li>
            <li className="flex items-center justify-center">
              <span className="bg-gray-700 px-2 py-1 rounded mr-2 text-xs">空格</span>
              <span>暂停/继续</span>
            </li>
            {isMobile && (
              <li className="flex items-center justify-center">
                <span>滑动屏幕控制</span>
              </li>
            )}
          </ul>
          {isMobile && (
            <div className="mt-2 text-center text-xs text-gray-400">
              在游戏区域滑动以控制蛇的方向
            </div>
          )}
        </div>
      </div>
    </div>
  );
}