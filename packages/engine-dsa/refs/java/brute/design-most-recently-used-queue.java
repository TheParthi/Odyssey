import java.util.*;

class BruteMRUQueue {
    private final List<Integer> items = new ArrayList<>();
    BruteMRUQueue(int n) { for (int i = 1; i <= n; i++) items.add(i); }
    int fetch(int k) {
        int value = items.get(k - 1);
        for (int i = k - 1; i < items.size() - 1; i++) items.set(i, items.get(i + 1));
        items.set(items.size() - 1, value);
        return value;
    }
}

class Solution {
    public int[] solve(int n, int[] fetches) {
        BruteMRUQueue queue = new BruteMRUQueue(n);
        int[] results = new int[fetches.length];
        for (int i = 0; i < fetches.length; i++) results[i] = queue.fetch(fetches[i]);
        return results;
    }
}
