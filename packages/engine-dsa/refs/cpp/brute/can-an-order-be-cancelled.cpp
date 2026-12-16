bool solve(int status) {
    vector<string> names = {"Placed", "Packed", "Shipped", "Delivered", "Cancelled"};
    string name = names[status];
    if (name == "Placed") return true;
    if (name == "Packed") return true;
    return false;
}
