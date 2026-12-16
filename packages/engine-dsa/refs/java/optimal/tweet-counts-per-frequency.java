import java.util.*;

class Solution {
    private final Map<String, List<Integer>> times = new HashMap<>();

    public Solution() {
    }

    private static int firstAtLeast(List<Integer> list, int x) {
        int lo = 0, hi = list.size();
        while (lo < hi) {
            int mid = (lo + hi) >>> 1;
            if (list.get(mid) < x) lo = mid + 1; else hi = mid;
        }
        return lo;
    }

    public void tweet(String a1, int a2) {
        List<Integer> list = times.computeIfAbsent(a1, k -> new ArrayList<>());
        list.add(firstAtLeast(list, a2), a2);
    }

    public int[] count(String a1, String a2, int a3, int a4) {
        int size = a1.equals("minute") ? 60 : a1.equals("hour") ? 3600 : 86400;
        int[] counts = new int[(a4 - a3) / size + 1];
        List<Integer> list = times.getOrDefault(a2, new ArrayList<>());
        for (int k = firstAtLeast(list, a3); k < list.size() && list.get(k) <= a4; k++) counts[(list.get(k) - a3) / size]++;
        return counts;
    }
}
