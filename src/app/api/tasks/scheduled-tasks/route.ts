import { NextRequest, NextResponse } from 'next/server'
import { readScheduledTasks, writeScheduledTasks, addScheduledTask, updateScheduledTask, deleteScheduledTask, updateScheduledTasks, deleteScheduledTasks } from '@/lib/data/server-scheduled-tasks'
import type { ScheduledTask } from '@/lib/data/storage'

// Ensure Node.js runtime for fs/path usage
export const runtime = 'nodejs'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const itemId = searchParams.get('itemId')
    
    const tasks = readScheduledTasks()
    
    if (itemId) {
      // 返回指定项目的任务
      const itemTasks = tasks.filter(task => task.itemId === itemId)
      return NextResponse.json({
        success: true,
        tasks: itemTasks
      })
    }
    
    // 返回所有任务
    return NextResponse.json({
      success: true,
      tasks
    })
  } catch (error) {
    
    return NextResponse.json({
      success: false,
      error: '获取定时任务失败'
    }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const task: ScheduledTask = await request.json()
    
    // 验证必要字段
    if (!task.id || !task.itemId || !task.name) {
      return NextResponse.json({
        success: false,
        error: '缺少必要字段'
      }, { status: 400 })
    }
    
    const success = addScheduledTask(task)
    
    if (success) {
      return NextResponse.json({
        success: true,
        message: '任务添加成功'
      })
    } else {
      return NextResponse.json({
        success: false,
        error: '任务添加失败'
      }, { status: 500 })
    }
  } catch (error) {
    
    return NextResponse.json({
      success: false,
      error: '添加定时任务失败'
    }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    
    // 支持批量更新
    if (Array.isArray(body)) {
      const success = updateScheduledTasks(body)
      if (success) {
        return NextResponse.json({
          success: true,
          message: `批量更新 ${body.length} 个任务成功`
        })
      } else {
        return NextResponse.json({
          success: false,
          error: '批量更新任务失败'
        }, { status: 500 })
      }
    }

    // 单个更新
    const task: ScheduledTask = body
    if (!task.id) {
      return NextResponse.json({
        success: false,
        error: '缺少任务ID'
      }, { status: 400 })
    }
    
    const success = updateScheduledTask(task)
    if (success) {
      return NextResponse.json({
        success: true,
        message: '任务更新成功'
      })
    } else {
      return NextResponse.json({
        success: false,
        error: '任务更新失败'
      }, { status: 500 })
    }
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: '更新定时任务失败'
    }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const taskId = searchParams.get('id')
    
    // 支持通过 query param 删除单个任务
    if (taskId) {
      const success = deleteScheduledTask(taskId)
      if (success) {
        return NextResponse.json({ success: true, message: '任务删除成功' })
      } else {
        return NextResponse.json({ success: false, error: '任务删除失败' }, { status: 500 })
      }
    }

    // 支持通过 JSON body 批量删除
    const body = await request.json().catch(() => ({}))
    if (Array.isArray(body.ids)) {
      const success = deleteScheduledTasks(body.ids)
      if (success) {
        return NextResponse.json({
          success: true,
          message: `批量删除 ${body.ids.length} 个任务成功`
        })
      } else {
        return NextResponse.json({
          success: false,
          error: '批量删除任务失败'
        }, { status: 500 })
      }
    }
    
    return NextResponse.json({
      success: false,
      error: '缺少任务ID或ID列表'
    }, { status: 400 })
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: '删除定时任务失败'
    }, { status: 500 })
  }
}
