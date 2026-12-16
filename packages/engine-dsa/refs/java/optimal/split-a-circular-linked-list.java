import java.util.*;

class Solution {
    public int[][] solve(int[] values) {
        int n = values.length, head = 0;
        int[] next = new int[n];
        for (int i = 0; i < n; i++) next[i] = (i + 1) % n;
        int slow = head, fast = head;
        while (next[fast] != head && next[next[fast]] != head) { slow = next[slow]; fast = next[next[fast]]; }
        if (next[next[fast]] == head) fast = next[fast];
        int second = next[slow];
        next[fast] = second;
        next[slow] = head;
        List<Integer> first = new ArrayList<>(), rest = new ArrayList<>();
        first.add(values[head]);
        for (int p = next[head]; p != head; p = next[p]) first.add(values[p]);
        rest.add(values[second]);
        for (int p = next[second]; p != second; p = next[p]) rest.add(values[p]);
        return new int[][] { first.stream().mapToInt(Integer::intValue).toArray(), rest.stream().mapToInt(Integer::intValue).toArray() };
    }
}
