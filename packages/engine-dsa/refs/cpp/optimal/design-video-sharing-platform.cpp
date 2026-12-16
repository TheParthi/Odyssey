class Solution {
    struct Video { string text; int views = 0, likes = 0, dislikes = 0; };
    unordered_map<int, Video> videos;
    priority_queue<int, vector<int>, greater<int>> freeIds;
    int nextId = 0;
public:
    Solution() {
    }

    int upload(string& a1) {
        int id;
        if (freeIds.empty()) id = nextId++;
        else { id = freeIds.top(); freeIds.pop(); }
        videos[id] = Video{a1};
        return id;
    }

    string watch(int a1, int a2, int a3) {
        auto it = videos.find(a1);
        if (it == videos.end()) return "-1";
        Video& v = it->second;
        v.views++;
        int end = min(a3, (int)v.text.size() - 1) + 1;
        if (a2 >= end) return "";
        return v.text.substr(a2, end - a2);
    }

    void like(int a1) {
        auto it = videos.find(a1);
        if (it != videos.end()) it->second.likes++;
    }

    void dislike(int a1) {
        auto it = videos.find(a1);
        if (it != videos.end()) it->second.dislikes++;
    }

    vector<int> likes(int a1) {
        auto it = videos.find(a1);
        if (it == videos.end()) return {-1};
        return {it->second.likes, it->second.dislikes};
    }

    int views(int a1) {
        auto it = videos.find(a1);
        return it == videos.end() ? -1 : it->second.views;
    }

    void remove(int a1) {
        if (videos.erase(a1)) freeIds.push(a1);
    }
};
