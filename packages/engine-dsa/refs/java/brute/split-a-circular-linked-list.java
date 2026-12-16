import java.util.*;

class Solution {
    public int[][] solve(int[] values) {
        int n = values.length;
        int[] next = new int[n];
        for (int i = 0; i < n; i++) next[i] = (i + 1) % n;
        int head = 0, count = 1;
        for (int p = next[head]; p != head; p = next[p]) count++;
        int size = (count + 1) / 2;
        int end = head;
        for (int k = 1; k < size; k++) end = next[end];
        int second = next[end];
        int last = second;
        while (next[last] != head) last = next[last];
        next[end] = head;
        next[last] = second;
        List<Integer> first = new ArrayList<>(), rest = new ArrayList<>();
        first.add(values[head]);
        for (int p = next[head]; p != head; p = next[p]) first.add(values[p]);
        rest.add(values[second]);
        for (int p = next[second]; p != second; p = next[p]) rest.add(values[p]);
        return new int[][]{first.stream().mapToInt(Integer::intValue).toArray(), rest.stream().mapToInt(Integer::intValue).toArray()};
    }
}
