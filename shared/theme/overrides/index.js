//
import Card from "./Card";
import Chip from "./Chip";
import Link from "./Link";
import Menu from "./Menu";
import Tabs from "./Tabs";
import Paper from "./Paper";
import Input from "./Input";
import Label from "./Label";
import Table from "./Table";
import Button from "./Button";
import Dialog from "./Dialog";
import Divider from "./Divider";
import Tooltip from "./Tooltip";
import Backdrop from "./Backdrop";
import Typography from "./Typography";
import Autocomplete from "./Autocomplete";

// ----------------------------------------------------------------------

export default function ComponentsOverrides(theme) {
  return Object.assign(
    Card(theme),
    Chip(theme),
    Link(theme),
    Menu(theme),
    Tabs(theme),
    Table(theme),
    Input(theme),
    Paper(theme),
    Button(theme),
    Dialog(theme),
    Divider(theme),
    Tooltip(theme),
    Typography(theme),
    Autocomplete(theme),
    // Label and Backdrop both style MuiBackdrop (one sets its text colour, the other its tint), so
    // they are merged: a plain Object.assign would keep only the last one.
    { MuiBackdrop: { ...Backdrop(theme).MuiBackdrop, ...Label(theme).MuiBackdrop } }
  );
}
