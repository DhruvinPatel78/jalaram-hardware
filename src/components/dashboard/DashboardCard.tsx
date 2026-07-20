import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpIcon, ArrowDownIcon, ArrowRightIcon } from 'lucide-react';
import { DivideIcon as LucideIcon } from 'lucide-react';

interface DashboardCardProps {
  title: string;
  value: string | number;
  description: string;
  trend: 'up' | 'down' | 'neutral';
  icon: LucideIcon;
  to: string;
  color: 'blue' | 'amber' | 'emerald' | 'rose';
  isLoading?: boolean;
  isAmount?: boolean;
}

const DashboardCard: React.FC<DashboardCardProps> = ({
  title,
  value,
  description,
  trend,
  icon: Icon,
  to,
  color,
  isLoading = false,
  isAmount = true,
}) => {
  const colorClasses = {
    blue: {
      bg: 'bg-blue-50',
      text: 'text-blue-800',
      iconBg: 'bg-blue-100'
    },
    amber: {
      bg: 'bg-amber-50',
      text: 'text-amber-800',
      iconBg: 'bg-amber-100'
    },
    emerald: {
      bg: 'bg-emerald-50',
      text: 'text-emerald-800',
      iconBg: 'bg-emerald-100'
    },
    rose: {
      bg: 'bg-rose-50',
      text: 'text-rose-800',
      iconBg: 'bg-rose-100'
    }
  };

  const trendIcon = {
    up: <ArrowUpIcon className="h-4 w-4 text-emerald-500" />,
    down: <ArrowDownIcon className="h-4 w-4 text-rose-500" />,
    neutral: null
  };

  const trendColor = {
    up: 'text-emerald-600',
    down: 'text-rose-600',
    neutral: 'text-gray-500'
  };

  const classes = colorClasses[color];

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <div className="p-5">
        <div className="flex items-center">
          <div className={`rounded-lg ${classes.iconBg} p-3`}>
            <Icon className={`h-6 w-6 ${classes.text}`} />
          </div>
          <div className="ml-5 w-0 flex-1">
            <dl>
              <dt className="text-sm font-medium text-gray-500 truncate">
                {title}
              </dt>
              <dd>
                {isLoading ? (
                  <div className="h-6 w-24 bg-gray-200 animate-pulse rounded"></div>
                ) : (
                  <div className="text-xl font-semibold text-gray-900">
                    {typeof value === 'number' ? isAmount ? value.toLocaleString('en-IN', { style: 'currency', currency: 'INR' }) : value : value}
                  </div>
                )}
              </dd>
            </dl>
          </div>
        </div>
      </div>
      <div className="bg-gray-50 px-5 py-3">
        <div className="flex items-center justify-between">
          {isLoading ? (
            <div className="h-4 w-32 bg-gray-200 animate-pulse rounded"></div>
          ) : (
            <div className="flex items-center text-sm">
              {trendIcon[trend]}
              <span className={`ml-1 ${trendColor[trend]}`}>
                {description}
              </span>
            </div>
          )}
          <Link 
            to={to}
            className="flex items-center text-sm font-medium text-blue-700 hover:text-blue-500 transition-colors"
          >
            View all
            <ArrowRightIcon className="ml-1 h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default DashboardCard;