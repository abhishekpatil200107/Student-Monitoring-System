import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import Card from "../ui/Card";

function ReportCard({
  title,
  description,
  icon: Icon,
  button = "Open Report",
  to,
  badge,
}) {
  return (
    <Link to={to} className="group block focus:outline-none">
      <Card className="h-full flex flex-col justify-between hover:border-indigo-300 transition shadow-sm hover:shadow-md cursor-pointer !p-6">
        <div className="space-y-4">
          <div className="flex items-start justify-between">
            <div className="rounded-2xl bg-indigo-50 p-3.5 text-indigo-600 ring-1 ring-indigo-500/20 group-hover:scale-105 transition-transform">
              <Icon size={24} />
            </div>
            {badge && (
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                {badge}
              </span>
            )}
          </div>

          <div>
            <h3 className="text-lg font-bold text-slate-800 group-hover:text-indigo-600 transition">
              {title}
            </h3>
            <p className="mt-1.5 text-xs leading-5 text-slate-500">
              {description}
            </p>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-indigo-600 group-hover:translate-x-1 transition-transform">
          <span>{button}</span>
          <ArrowUpRight size={16} />
        </div>
      </Card>
    </Link>
  );
}

export default ReportCard;
