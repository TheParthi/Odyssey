import java.util.*;

class Solution {
    public String solve(String s) {
        TreeMap<Character, Integer> count = new TreeMap<>();
        for (char ch : s.toCharArray()) count.merge(ch, 1, Integer::sum);
        PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> a[0] != b[0] ? b[0] - a[0] : a[1] - b[1]);
        for (Map.Entry<Character, Integer> e : count.entrySet()) heap.add(new int[]{e.getValue(), e.getKey()});
        StringBuilder out = new StringBuilder();
        while (heap.size() >= 2) {
            int[] a = heap.poll(), b = heap.poll();
            out.append((char) a[1]).append((char) b[1]);
            if (a[0] > 1) heap.add(new int[]{a[0] - 1, a[1]});
            if (b[0] > 1) heap.add(new int[]{b[0] - 1, b[1]});
        }
        if (heap.size() == 1) {
            if (heap.peek()[0] > 1) return "";
            out.append((char) heap.peek()[1]);
        }
        return out.toString();
    }
}
