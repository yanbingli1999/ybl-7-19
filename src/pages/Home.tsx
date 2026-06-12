import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Trash2, Play, FolderKanban, Activity, Calendar, X, Archive, RotateCcw, AlertTriangle, Box } from 'lucide-react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import type { Project } from '../../shared/types.js';

type ProjectListItem = Project & {
  variableCount: number;
  simulationCount: number;
  lastSimulationAt: string | null;
};

type TabKey = 'active' | 'archived';

export default function Home() {
  const navigate = useNavigate();
  const {
    projects, archivedProjects, setProjects, setArchivedProjects,
    setLoading, setError, moveToArchived, moveFromArchived, removeFromArchived,
  } = useAppStore();
  const [showModal, setShowModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteStep, setDeleteStep] = useState<number>(0);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteTargetName, setDeleteTargetName] = useState('');
  const [deleteFromTab, setDeleteFromTab] = useState<TabKey>('active');
  const [activeTab, setActiveTab] = useState<TabKey>('active');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadProjects = async () => {
    setLoading(true);
    try {
      const [activeList, archivedList] = await Promise.all([
        api.projects.list(false),
        api.projects.list(true),
      ]);
      setProjects(activeList as unknown as ProjectListItem[]);
      setArchivedProjects(archivedList as unknown as ProjectListItem[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setSubmitting(true);
    try {
      const created = await api.projects.create({ name: newName.trim(), description: newDesc.trim() });
      setShowModal(false);
      setNewName('');
      setNewDesc('');
      navigate(`/project/${created.id}`);
    } catch (err) {
      alert(err instanceof Error ? err.message : '创建失败');
    } finally {
      setSubmitting(false);
    }
  };

  const openDeleteConfirm = (id: string, name: string, from: TabKey, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDeletingId(id);
    setDeleteTargetName(name);
    setDeleteFromTab(from);
    setDeleteStep(1);
    setDeleteConfirmText('');
  };

  const cancelDelete = () => {
    setDeletingId(null);
    setDeleteStep(0);
    setDeleteConfirmText('');
    setDeleteTargetName('');
  };

  const proceedDeleteStep2 = () => {
    setDeleteStep(2);
  };

  const handleDelete = async () => {
    if (!deletingId || deleteConfirmText.trim() !== deleteTargetName.trim()) return;
    try {
      await api.projects.remove(deletingId);
      if (deleteFromTab === 'archived') {
        removeFromArchived(deletingId);
      }
      cancelDelete();
      loadProjects();
    } catch (err) {
      alert(err instanceof Error ? err.message : '删除失败');
    }
  };

  const handleArchive = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActionLoading(id);
    try {
      await api.projects.archive(id);
      moveToArchived(id);
    } catch (err) {
      alert(err instanceof Error ? err.message : '归档失败');
    } finally {
      setActionLoading(null);
    }
  };

  const handleUnarchive = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActionLoading(id);
    try {
      await api.projects.unarchive(id);
      moveFromArchived(id);
    } catch (err) {
      alert(err instanceof Error ? err.message : '恢复失败');
    } finally {
      setActionLoading(null);
    }
  };

  const totalSims = projects.reduce((s, p) => s + (p as any).simulationCount, 0);
  const totalVars = projects.reduce((s, p) => s + (p as any).variableCount, 0);
  const displayList: ProjectListItem[] = activeTab === 'active'
    ? (projects as unknown as ProjectListItem[])
    : (archivedProjects as unknown as ProjectListItem[]);

  return (
    <div className="min-h-screen">
      <header className="relative overflow-hidden border-b border-monte-border">
        <div className="absolute inset-0 bg-gradient-to-b from-monte-accent/10 via-transparent to-transparent pointer-events-none" />
        <div className="relative container mx-auto px-6 py-12">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-monte-accent/10 border border-monte-accent/30 mb-4">
                <Activity className="w-4 h-4 text-monte-accent" />
                <span className="text-xs font-medium text-monte-accent uppercase tracking-wider">蒙特卡洛风险分析</span>
              </div>
              <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-white via-indigo-100 to-purple-200 bg-clip-text text-transparent mb-3 font-mono">
                风险量化工作台
              </h1>
              <p className="text-monte-muted text-lg max-w-2xl">
                通过蒙特卡洛模拟方法，量化项目的成本、工期和收益风险。可视化结果分布、识别关键变量、辅助科学决策。
              </p>
            </div>
            <div className="flex gap-4">
              <div className="card card-hover min-w-[120px] text-center">
                <div className="text-3xl font-bold text-white font-mono">{projects.length}</div>
                <div className="text-xs text-monte-muted mt-1">活跃项目</div>
              </div>
              <div className="card card-hover min-w-[120px] text-center">
                <div className="text-3xl font-bold text-monte-accent font-mono">{totalSims}</div>
                <div className="text-xs text-monte-muted mt-1">累计模拟</div>
              </div>
              <div className="card card-hover min-w-[120px] text-center">
                <div className="text-3xl font-bold text-monte-safe font-mono">{totalVars}</div>
                <div className="text-xs text-monte-muted mt-1">变量总数</div>
              </div>
              {archivedProjects.length > 0 && (
                <div className="card card-hover min-w-[120px] text-center border-dashed">
                  <div className="text-3xl font-bold text-monte-muted font-mono">{archivedProjects.length}</div>
                  <div className="text-xs text-monte-muted mt-1">已归档</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-10">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                <FolderKanban className="w-6 h-6 text-monte-accent" />
                我的项目
              </h2>
            </div>
            <p className="text-sm text-monte-muted">创建项目开始蒙特卡洛风险模拟，归档不再活跃的项目保持首页整洁</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="inline-flex rounded-xl border border-monte-border bg-monte-bg/50 p-1">
              <button
                onClick={() => setActiveTab('active')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                  activeTab === 'active'
                    ? 'bg-monte-accent/20 text-monte-accent border border-monte-accent/30'
                    : 'text-monte-muted hover:text-white'
                }`}
              >
                <FolderKanban className="w-4 h-4" />
                活跃项目
                <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                  activeTab === 'active' ? 'bg-monte-accent/30' : 'bg-monte-border/50'
                }`}>
                  {projects.length}
                </span>
              </button>
              <button
                onClick={() => setActiveTab('archived')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                  activeTab === 'archived'
                    ? 'bg-monte-accent/20 text-monte-accent border border-monte-accent/30'
                    : 'text-monte-muted hover:text-white'
                }`}
              >
                <Archive className="w-4 h-4" />
                归档项目
                <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                  activeTab === 'archived' ? 'bg-monte-accent/30' : 'bg-monte-border/50'
                }`}>
                  {archivedProjects.length}
                </span>
              </button>
            </div>
            {activeTab === 'active' && (
              <button onClick={() => setShowModal(true)} className="btn-primary">
                <Plus className="w-4 h-4" />
                新建项目
              </button>
            )}
          </div>
        </div>

        {displayList.length === 0 ? (
          <div className="card text-center py-20">
            <div className={`w-20 h-20 mx-auto mb-6 rounded-2xl border flex items-center justify-center ${
              activeTab === 'active'
                ? 'bg-monte-accent/10 border-monte-accent/30'
                : 'bg-monte-muted/10 border-monte-muted/30'
            }`}>
              {activeTab === 'active' ? (
                <FolderKanban className="w-10 h-10 text-monte-accent" />
              ) : (
                <Box className="w-10 h-10 text-monte-muted" />
              )}
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">
              {activeTab === 'active' ? '还没有活跃项目' : '归档列表为空'}
            </h3>
            <p className="text-monte-muted mb-6 max-w-md mx-auto">
              {activeTab === 'active'
                ? '创建一个新项目，添加成本、工期、收益等变量，设置范围后开始蒙特卡洛模拟分析。'
                : '不再活跃的项目可以归档到这里，保持首页整洁。归档项目可以随时恢复或查看历史结果。'}
            </p>
            {activeTab === 'active' && (
              <button onClick={() => setShowModal(true)} className="btn-primary">
                <Plus className="w-4 h-4" />
                创建第一个项目
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {displayList.map(p => (
              <Link
                key={p.id}
                to={`/project/${p.id}`}
                className={`card group block relative overflow-hidden ${
                  activeTab === 'archived' ? 'card-hover opacity-90 border-dashed' : 'card-hover'
                }`}
              >
                {activeTab === 'archived' ? (
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-monte-muted/50 to-monte-muted/30" />
                ) : (
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-monte-accent to-monte-accent2 opacity-0 group-hover:opacity-100 transition-opacity" />
                )}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className={`text-lg font-semibold truncate transition-colors ${
                        activeTab === 'archived'
                          ? 'text-monte-muted group-hover:text-white'
                          : 'text-white group-hover:text-monte-accent'
                      }`}>
                        {p.name}
                      </h3>
                      {activeTab === 'archived' && (
                        <span className="badge text-[10px] bg-monte-muted/15 text-monte-muted border border-monte-muted/30 flex-shrink-0">
                          已归档
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-monte-muted line-clamp-2 min-h-[40px]">{p.description || '暂无描述'}</p>
                  </div>
                  <div className="flex items-center gap-1 ml-3 flex-shrink-0">
                    {activeTab === 'active' ? (
                      <button
                        onClick={(e) => handleArchive(p.id, e)}
                        disabled={actionLoading === p.id}
                        className="p-2 rounded-lg text-monte-muted hover:text-monte-accent hover:bg-monte-accent/10 transition-all"
                        title="归档项目"
                      >
                        <Archive className={`w-4 h-4 ${actionLoading === p.id ? 'animate-spin' : ''}`} />
                      </button>
                    ) : (
                      <button
                        onClick={(e) => handleUnarchive(p.id, e)}
                        disabled={actionLoading === p.id}
                        className="p-2 rounded-lg text-monte-muted hover:text-monte-safe hover:bg-monte-safe/10 transition-all"
                        title="恢复项目"
                      >
                        <RotateCcw className={`w-4 h-4 ${actionLoading === p.id ? 'animate-spin' : ''}`} />
                      </button>
                    )}
                    <button
                      onClick={(e) => openDeleteConfirm(p.id, p.name, activeTab, e)}
                      disabled={deletingId === p.id}
                      className="p-2 rounded-lg text-monte-muted hover:text-monte-danger hover:bg-monte-danger/10 transition-all"
                      title="删除项目"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 mb-4">
                  <div className="text-center py-2 rounded-lg bg-monte-bg/50">
                    <div className={`text-lg font-bold font-mono ${activeTab === 'archived' ? 'text-monte-muted' : 'text-monte-accent'}`}>
                      {p.variableCount}
                    </div>
                    <div className="text-[10px] text-monte-muted uppercase tracking-wider">变量</div>
                  </div>
                  <div className="text-center py-2 rounded-lg bg-monte-bg/50">
                    <div className={`text-lg font-bold font-mono ${activeTab === 'archived' ? 'text-monte-muted' : 'text-monte-safe'}`}>
                      {p.simulationCount}
                    </div>
                    <div className="text-[10px] text-monte-muted uppercase tracking-wider">模拟</div>
                  </div>
                  <div className="text-center py-2 rounded-lg bg-monte-bg/50">
                    <div className={`text-lg font-bold font-mono ${activeTab === 'archived' ? 'text-monte-muted' : 'text-white'}`}>
                      {p.variableCount > 0 ? (p.variableCount > 0 && p.simulationCount > 0 ? '✓' : '⋯') : '!'}
                    </div>
                    <div className="text-[10px] text-monte-muted uppercase tracking-wider">状态</div>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1 text-monte-muted">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{new Date(p.updatedAt || p.createdAt).toLocaleDateString('zh-CN')}</span>
                  </div>
                  <div className={`flex items-center gap-1 transition-opacity ${
                    activeTab === 'archived'
                      ? 'text-monte-muted opacity-100'
                      : 'text-monte-accent opacity-0 group-hover:opacity-100'
                  }`}>
                    {activeTab === 'archived' ? (
                      <>
                        <Box className="w-3.5 h-3.5" />
                        <span>查看详情</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        <span>进入项目</span>
                      </>
                    )}
                  </div>
                </div>
                {p.lastSimulationAt && (
                  <div className="mt-3 pt-3 border-t border-monte-border/50 text-xs text-monte-muted flex items-center gap-1.5">
                    <Activity className={`w-3 h-3 ${activeTab === 'archived' ? 'text-monte-muted' : 'text-monte-safe'}`} />
                    最近模拟: {new Date(p.lastSimulationAt).toLocaleString('zh-CN')}
                  </div>
                )}
                {activeTab === 'archived' && p.archivedAt && (
                  <div className="mt-2 pt-2 text-xs text-monte-muted/70 flex items-center gap-1.5">
                    <Archive className="w-3 h-3" />
                    归档时间: {new Date(p.archivedAt).toLocaleString('zh-CN')}
                  </div>
                )}
              </Link>
            ))}
          </div>
        )}
      </main>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="card w-full max-w-md shadow-2xl relative">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-monte-muted hover:text-white hover:bg-monte-border transition-all"
            >
              <X className="w-4 h-4" />
            </button>
            <h2 className="text-xl font-bold text-white mb-5 flex items-center gap-2">
              <Plus className="w-5 h-5 text-monte-accent" />
              新建项目
            </h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="label">项目名称 *</label>
                <input
                  type="text"
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  placeholder="例如：新办公楼建造项目"
                  className="input"
                  autoFocus
                />
              </div>
              <div>
                <label className="label">项目描述</label>
                <textarea
                  value={newDesc}
                  onChange={e => setNewDesc(e.target.value)}
                  placeholder="项目的简单介绍，用于快速识别..."
                  rows={3}
                  className="input resize-none"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">
                  取消
                </button>
                <button type="submit" disabled={submitting || !newName.trim()} className="btn-primary flex-1">
                  {submitting ? '创建中...' : '创建项目'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteStep > 0 && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="card w-full max-w-md shadow-2xl">
            <div className="flex items-start gap-3 mb-5">
              <div className="p-2.5 rounded-xl bg-monte-danger/15 border border-monte-danger/30 flex-shrink-0">
                <AlertTriangle className="w-6 h-6 text-monte-danger" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-white mb-1">
                  {deleteStep === 1 ? '确认删除项目？' : '最终确认：永久删除'}
                </h2>
                <p className="text-sm text-monte-muted">
                  <span className="font-medium text-white">「{deleteTargetName}」</span>
                </p>
              </div>
            </div>

            {deleteStep === 1 ? (
              <>
                <div className="p-4 rounded-xl bg-monte-bg/60 border border-monte-danger/20 space-y-2 mb-5">
                  <p className="text-sm text-monte-danger font-medium flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    删除后将无法恢复：
                  </p>
                  <ul className="text-sm text-monte-muted space-y-1 pl-5 list-disc">
                    <li>所有变量定义及参数配置</li>
                    <li>全部历史模拟结果</li>
                    <li>对比分析记录</li>
                  </ul>
                </div>
                <div className="flex gap-3">
                  <button onClick={cancelDelete} className="btn-secondary flex-1">
                    取消
                  </button>
                  <button
                    onClick={proceedDeleteStep2}
                    className="flex-1 py-2.5 rounded-xl font-semibold text-white bg-monte-danger hover:bg-monte-danger/80 transition-all"
                  >
                    继续删除
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="space-y-3 mb-5">
                  <p className="text-sm text-monte-muted">
                    为了确保是您本人操作，请在下方输入项目名称以确认删除：
                  </p>
                  <div className="p-3 rounded-lg bg-monte-bg border border-monte-border/50">
                    <p className="text-xs text-monte-muted mb-1">请输入：</p>
                    <p className="text-sm font-mono font-bold text-monte-accent select-all">{deleteTargetName}</p>
                  </div>
                  <input
                    type="text"
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    placeholder="在此输入项目名称"
                    className="input font-mono"
                    autoFocus
                  />
                </div>
                <div className="flex gap-3">
                  <button onClick={cancelDelete} className="btn-secondary flex-1">
                    取消
                  </button>
                  <button
                    onClick={handleDelete}
                    disabled={deleteConfirmText.trim() !== deleteTargetName.trim()}
                    className={`flex-1 py-2.5 rounded-xl font-semibold text-white transition-all ${
                      deleteConfirmText.trim() === deleteTargetName.trim()
                        ? 'bg-monte-danger hover:bg-monte-danger/80'
                        : 'bg-monte-border cursor-not-allowed opacity-50'
                    }`}
                  >
                    <Trash2 className="w-4 h-4 inline mr-1.5" />
                    永久删除
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
