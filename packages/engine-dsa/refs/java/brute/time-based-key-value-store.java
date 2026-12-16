import java.util.*;

class TimeMap {
    private final List<String> keys = new ArrayList<>();
    private final List<Integer> times = new ArrayList<>();
    private final List<String> values = new ArrayList<>();

    void set(String key, String value, int time) {
        keys.add(key);
        times.add(time);
        values.add(value);
    }

    String get(String key, int time) {
        int best = 0;
        String ans = "";
        for (int i = 0; i < keys.size(); i++) {
            int t = times.get(i);
            if (keys.get(i).equals(key) && t <= time && t > best) {
                best = t;
                ans = values.get(i);
            }
        }
        return ans;
    }
}

class Solution {
    public String[] solve(Op[] ops) {
        TimeMap tm = new TimeMap();
        List<String> out = new ArrayList<>();
        for (Op o : ops) {
            if (o.op.equals("set")) tm.set(o.a1, o.a2, o.a3);
            else out.add(tm.get(o.a1, o.a3));
        }
        return out.toArray(new String[0]);
    }
}
