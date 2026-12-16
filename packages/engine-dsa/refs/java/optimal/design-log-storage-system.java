import java.util.*;

class Solution {
    private final TreeMap<String, List<Integer>> logs = new TreeMap<>();
    private static final Map<String, Integer> CUT = Map.of("Year", 4, "Month", 7, "Day", 10, "Hour", 13, "Minute", 16, "Second", 19);

    public Solution() {
    }

    public void put(int a1, String a2) {
        logs.computeIfAbsent(a2, z -> new ArrayList<>()).add(a1);
    }

    public int[] get(String a1, String a2, String a3) {
        int len = CUT.get(a3);
        String from = a1.substring(0, len) + "0000:00:00:00:00:00".substring(len);
        String to = a2.substring(0, len) + "9999:99:99:99:99:99".substring(len);
        List<Integer> ids = new ArrayList<>();
        if (from.compareTo(to) <= 0)
            for (List<Integer> l : logs.subMap(from, true, to, true).values()) ids.addAll(l);
        Collections.sort(ids);
        int[] r = new int[ids.size()];
        for (int i = 0; i < r.length; i++) r[i] = ids.get(i);
        return r;
    }
}
