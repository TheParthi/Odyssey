class TrafficLight {
    int green = 1;
public:
    void carArrived(int carId, int roadId, int direction, vector<string>& log) {
        string road = roadId == 1 ? "A" : "B";
        if (green != roadId) {
            green = roadId;
            log.push_back("Road " + road + " turns green");
        }
        log.push_back("Car " + to_string(carId) + " crosses road " + road + " in direction " + to_string(direction));
    }
};
vector<string> solve(vector<int>& cars, vector<int>& directions) {
    TrafficLight light;
    vector<string> log;
    for (size_t i = 0; i < cars.size(); i++) {
        int roadId = directions[i] <= 2 ? 1 : 2;
        light.carArrived(cars[i], roadId, directions[i], log);
    }
    return log;
}
