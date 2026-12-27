
import React from 'react';
import { Link, useLocation } from "react-router-dom";
import { Tooltip } from '@mui/material';
import { Building2 } from 'lucide-react';

import AlarmClockCheck from '../../../utils/Icons/AlarmClockCheck';
import CreditCard from '../../../utils/Icons/CreditCard';
import Wallet from '../../../utils/Icons/Wallet';
import TableView from '../../../utils/Icons/TableView';
import TableEntry from '../../../utils/Icons/TableEntry';
import Dashboard from '../../../utils/Icons/Dashboard';
import Settings from '../../../utils/Icons/Settings';
import Planner from '../../../utils/Icons/Planner';

function FileTree({ open, setOpen }) {
    const location = useLocation();

    // Only apply 'btn-active' if pathname starts with /dashboard/
    const isActive = (path) => {
        if (
            (path === "/dashboard/investment/table-view" || path === "/dashboard/investment/portfolio") &&
            (location.pathname === "/dashboard/investment/table-view" || location.pathname === "/dashboard/investment/portfolio")
        ) {
            return true;
        }
        if (
            (path === "/dashboard/investment/planner" || path === "/dashboard/investment/settings") &&
            (location.pathname === "/dashboard/investment/planner" || location.pathname === "/dashboard/investment/settings")
        ) {
            return true;
        }
        return location.pathname === path && location.pathname.startsWith("/dashboard/");
    };

    const getLinkClass = (path) => {
        const baseClass = "btn btn-success btn-soft justify-start m-1";
        return isActive(path) ? `${baseClass} btn-active` : baseClass;
    };

    const handleLinkClick = () => {
        if (window.innerWidth < 768 && setOpen) {
            setOpen(false);
        }
    };

    // DaisyUI style for MUI Tooltip
    const tooltipSlotProps = {
        tooltip: {
            className: "bg-neutral text-neutral-content rounded px-2 py-1 text-sm font-medium shadow-lg"
        },
        arrow: {
            className: "text-neutral"
        }
    };

    return (
        <>
            {/* Habit Tracker */}
            <ul>
                <li>
                    <details>
                        <summary
                            className="btn btn-ghost justify-start m-1"
                        >
                            <Tooltip title={!open ? "Habit Tracker" : ""} placement="right" arrow slotProps={tooltipSlotProps}>
                                <div className="flex items-center">
                                    <AlarmClockCheck />
                                    {open && <span className="ml-2">Habit Tracker</span>}
                                </div>
                            </Tooltip>
                        </summary>
                        <ul className='ml-0'>
                            <li>
                                <Tooltip title={!open ? "Logging" : ""} placement="right" arrow slotProps={tooltipSlotProps}>
                                    <Link
                                        to="/dashboard/habit/table-entry"
                                        onClick={handleLinkClick}
                                        className={getLinkClass("/dashboard/habit/table-entry")}
                                    >
                                        <TableEntry />
                                        {open && <span className="ml-2">Logging</span>}
                                    </Link>
                                </Tooltip>
                            </li>
                            <li>
                                <Tooltip title={!open ? "Dashboard" : ""} placement="right" arrow slotProps={tooltipSlotProps}>
                                    <Link
                                        to="/dashboard/habit/dashboard"
                                        onClick={handleLinkClick}
                                        className={getLinkClass("/dashboard/habit/dashboard")}
                                    >
                                        <Dashboard />
                                        {open && <span className="ml-2">Dashboard</span>}
                                    </Link>
                                </Tooltip>
                            </li>
                            <li>
                                <Tooltip title={!open ? "Habit Profile" : ""} placement="right" arrow slotProps={tooltipSlotProps}>
                                    <Link
                                        to="/dashboard/habit/logging"
                                        onClick={handleLinkClick}
                                        className={getLinkClass("/dashboard/habit/logging")}
                                    >
                                        <TableView />
                                        {open && <span className="ml-2">Habit Profile</span>}
                                    </Link>
                                </Tooltip>
                            </li>
                            <li>
                                <Tooltip title={!open ? "Settings" : ""} placement="right" arrow slotProps={tooltipSlotProps}>
                                    <Link
                                        to="/dashboard/habit/settings"
                                        onClick={handleLinkClick}
                                        className={getLinkClass("/dashboard/habit/settings")}
                                    >
                                        <Settings />
                                        {open && <span className="ml-2">Settings</span>}
                                    </Link>
                                </Tooltip>
                            </li>
                        </ul>
                    </details>
                </li>
            </ul>

            {/* Expense Tracker */}
            <ul>
                <li>
                    <details>
                        <summary
                            className="btn btn-ghost justify-start m-1"
                        >
                            <Tooltip title={!open ? "Expense Tracker" : ""} placement="right" arrow slotProps={tooltipSlotProps}>
                                <div className="flex items-center">
                                    <CreditCard />
                                    {open && <span className="ml-2">Expense Tracker</span>}
                                </div>
                            </Tooltip>
                        </summary>
                        <ul className='ml-0'>
                            <li>
                                <Tooltip title={!open ? "Expenses" : ""} placement="right" arrow slotProps={tooltipSlotProps}>
                                    <Link
                                        to="/dashboard/expense/table-entry"
                                        onClick={handleLinkClick}
                                        className={getLinkClass("/dashboard/expense/table-entry")}
                                    >
                                        <TableEntry />
                                        {open && <span className="ml-2">Expenses</span>}
                                    </Link>
                                </Tooltip>
                            </li>
                            <li>
                                <Tooltip title={!open ? "Dashboard" : ""} placement="right" arrow slotProps={tooltipSlotProps}>
                                    <Link
                                        to="/dashboard/expense/dashboard"
                                        onClick={handleLinkClick}
                                        className={getLinkClass("/dashboard/expense/dashboard")}
                                    >
                                        <Dashboard />
                                        {open && <span className="ml-2">Dashboard</span>}
                                    </Link>
                                </Tooltip>
                            </li>
                            <li>
                                <Tooltip title={!open ? "Budgeting" : ""} placement="right" arrow slotProps={tooltipSlotProps}>
                                    <Link
                                        to="/dashboard/expense/table-view"
                                        onClick={handleLinkClick}
                                        className={getLinkClass("/dashboard/expense/table-view")}
                                    >
                                        <TableView />
                                        {open && <span className="ml-2">Budgeting</span>}
                                    </Link>
                                </Tooltip>
                            </li>
                            <li>
                                <Tooltip title={!open ? "Sources" : ""} placement="right" arrow slotProps={tooltipSlotProps}>
                                    <Link
                                        to="/dashboard/expense/settings"
                                        onClick={handleLinkClick}
                                        className={getLinkClass("/dashboard/expense/settings")}
                                    >
                                        <Building2 className="h-5 w-5" />
                                        {open && <span className="ml-2">Sources</span>}
                                    </Link>
                                </Tooltip>
                            </li>
                        </ul>
                    </details>
                </li>
            </ul>

            {/* Investment Tracker */}
            <ul>
                <li>
                    <details>
                        <summary
                            className="btn btn-ghost justify-start m-1"
                        >
                            <Tooltip title={!open ? "Investment Tracker" : ""} placement="right" arrow slotProps={tooltipSlotProps}>
                                <div className="flex items-center">
                                    <Wallet />
                                    {open && <span className="ml-2">Investment Tracker</span>}
                                </div>
                            </Tooltip>
                        </summary>
                        <ul className='ml-0'>
                            <li>
                                <Tooltip title={!open ? "Table Entry" : ""} placement="right" arrow slotProps={tooltipSlotProps}>
                                    <Link
                                        to="/dashboard/investment/table-entry"
                                        onClick={handleLinkClick}
                                        className={getLinkClass("/dashboard/investment/table-entry")}
                                    >
                                        <TableEntry />
                                        {open && <span className="ml-2">Table Entry</span>}
                                    </Link>
                                </Tooltip>
                            </li>
                            <li>
                                <Tooltip title={!open ? "Dashboard" : ""} placement="right" arrow slotProps={tooltipSlotProps}>
                                    <Link
                                        to="/dashboard/investment/dashboard"
                                        onClick={handleLinkClick}
                                        className={getLinkClass("/dashboard/investment/dashboard")}
                                    >
                                        <Dashboard />
                                        {open && <span className="ml-2">Dashboard</span>}
                                    </Link>
                                </Tooltip>
                            </li>
                            <li>
                                <Tooltip title={!open ? "Portfolio" : ""} placement="right" arrow slotProps={tooltipSlotProps}>
                                    <Link
                                        to="/dashboard/investment/portfolio"
                                        onClick={handleLinkClick}
                                        className={getLinkClass("/dashboard/investment/portfolio")}
                                    >
                                        <TableView />
                                        {open && <span className="ml-2">Portfolio</span>}
                                    </Link>
                                </Tooltip>
                            </li>
                            <li>
                                <Tooltip title={!open ? "Planner" : ""} placement="right" arrow slotProps={tooltipSlotProps}>
                                    <Link
                                        to="/dashboard/investment/planner"
                                        onClick={handleLinkClick}
                                        className={getLinkClass("/dashboard/investment/planner")}
                                    >
                                        <Planner />
                                        {open && <span className="ml-2">Planner</span>}
                                    </Link>
                                </Tooltip>
                            </li>
                        </ul>
                    </details>
                </li>
            </ul>
        </>
    );
}

export default FileTree;
