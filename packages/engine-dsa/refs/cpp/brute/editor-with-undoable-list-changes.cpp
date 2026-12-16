vector<string> solve(vector<Op>& ops) {
    vector<int> list;
    vector<vector<int>> saved;
    vector<string> out;
    for (auto& op : ops) {
        if (op.op == "INSERT") {
            int i = *op.a1;
            if (i < 0 || i > (int)list.size()) out.push_back("INVALID");
            else {
                saved.push_back(list);
                list.insert(list.begin() + i, *op.a2);
                out.push_back("");
            }
        } else if (op.op == "DELETE") {
            int i = *op.a1;
            if (i < 0 || i >= (int)list.size()) out.push_back("INVALID");
            else {
                saved.push_back(list);
                list.erase(list.begin() + i);
                out.push_back("");
            }
        } else if (op.op == "UNDO") {
            if (saved.empty()) out.push_back("EMPTY HISTORY");
            else {
                list = saved.back();
                saved.pop_back();
                out.push_back("");
            }
        } else {
            string s;
            for (size_t j = 0; j < list.size(); j++) {
                if (j) s += ' ';
                s += to_string(list[j]);
            }
            out.push_back(s);
        }
    }
    return out;
}
