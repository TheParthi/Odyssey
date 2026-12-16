struct LfuItem {
    int key, value, cnt, last;
};

vector<optional<int>> solve(int cap, vector<Op>& ops) {
    vector<LfuItem> items;
    vector<optional<int>> out;
    int time = 0;
    for (auto& op : ops) {
        time++;
        int at = -1;
        for (int i = 0; i < (int)items.size(); i++) if (items[i].key == op.key) { at = i; break; }
        if (op.name == "get") {
            if (at < 0) { out.push_back(-1); continue; }
            items[at].cnt++;
            items[at].last = time;
            out.push_back(items[at].value);
        } else {
            if (at >= 0) {
                items[at].value = op.value;
                items[at].cnt++;
                items[at].last = time;
            } else {
                if ((int)items.size() == cap) {
                    int v = 0;
                    for (int i = 1; i < (int)items.size(); i++) {
                        if (items[i].cnt < items[v].cnt || (items[i].cnt == items[v].cnt && items[i].last < items[v].last)) v = i;
                    }
                    items.erase(items.begin() + v);
                }
                items.push_back({op.key, op.value, 1, time});
            }
            out.push_back(nullopt);
        }
    }
    return out;
}
