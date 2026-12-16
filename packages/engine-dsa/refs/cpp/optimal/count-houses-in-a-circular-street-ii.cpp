struct Street {
    vector<int> doors; int at = 0;
    Street(const vector<int>& d) : doors(d) {}
    bool isDoorOpen() { return doors[at] == 1; }
    void closeDoor() { doors[at] = 0; }
    void moveRight() { at = (at + 1) % (int)doors.size(); }
};

int solve(vector<int>& doors, int k) {
    Street street(doors);
    bool open = street.isDoorOpen();
    while (!open) { street.moveRight(); open = street.isDoorOpen(); }
    int answer = 0;
    for (int step = 1; step <= k; step++) {
        street.moveRight();
        open = street.isDoorOpen();
        if (open) { answer = step; street.closeDoor(); }
    }
    return answer;
}
