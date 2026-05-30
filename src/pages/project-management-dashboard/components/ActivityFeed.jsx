import React from 'react';
import Icon from '../../../components/AppIcon';

const ActivityFeed = ({ activities }) => {
  const getActivityIcon = (type) => {
    const iconMap = {
      'project_created': 'FolderPlus',
      'status_changed': 'RefreshCw',
      'milestone_completed': 'CheckCircle2',
      'budget_updated': 'DollarSign',
      'file_uploaded': 'Upload',
      'comment_added': 'MessageSquare',
      'team_member_added': 'UserPlus',
      'deadline_approaching': 'AlertCircle'
    };
    return iconMap?.[type] || 'Activity';
  };

  const getActivityColor = (type) => {
    const colorMap = {
      'project_created': 'text-success',
      'status_changed': 'text-primary',
      'milestone_completed': 'text-success',
      'budget_updated': 'text-warning',
      'file_uploaded': 'text-accent',
      'comment_added': 'text-secondary',
      'team_member_added': 'text-primary',
      'deadline_approaching': 'text-error'
    };
    return colorMap?.[type] || 'text-muted-foreground';
  };

  const formatTimeAgo = (date) => {
    const now = new Date();
    const activityDate = new Date(date);
    const diffInMinutes = Math.floor((now - activityDate) / (1000 * 60));

    if (diffInMinutes < 1) return 'Hace un momento';
    if (diffInMinutes < 60) return `Hace ${diffInMinutes} min`;
    if (diffInMinutes < 1440) return `Hace ${Math.floor(diffInMinutes / 60)} h`;
    return `Hace ${Math.floor(diffInMinutes / 1440)} días`;
  };

  return (
    <div className="bg-card border border-border rounded-lg overflow-hidden">
      <div className="px-4 md:px-5 lg:px-6 py-3 md:py-4 border-b border-border">
        <h3 className="text-base md:text-lg font-heading font-semibold text-foreground">
          Actividad Reciente
        </h3>
      </div>
      <div className="divide-y divide-border max-h-[400px] md:max-h-[500px] lg:max-h-[600px] overflow-y-auto">
        {activities?.map((activity) => (
          <div 
            key={activity?.id}
            className="px-4 md:px-5 lg:px-6 py-3 md:py-4 hover:bg-muted hover:bg-opacity-50 transition-colors"
          >
            <div className="flex items-start gap-3">
              <div className={`flex items-center justify-center w-8 h-8 md:w-10 md:h-10 rounded-full bg-muted flex-shrink-0 ${getActivityColor(activity?.type)}`}>
                <Icon name={getActivityIcon(activity?.type)} size={16} className="md:w-5 md:h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs md:text-sm text-foreground mb-1">
                  <span className="font-medium">{activity?.user}</span>
                  {' '}
                  <span className="text-muted-foreground">{activity?.action}</span>
                  {' '}
                  <span className="font-medium">{activity?.target}</span>
                </p>
                {activity?.description && (
                  <p className="text-xs text-muted-foreground mb-1">
                    {activity?.description}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  {formatTimeAgo(activity?.timestamp)}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ActivityFeed;