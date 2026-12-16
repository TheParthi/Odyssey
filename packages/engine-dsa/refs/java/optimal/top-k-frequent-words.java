import java.util.*;

class Solution {
    public String[] solve(String[] words, int k) {
        Map<String, Integer> cnt = new HashMap<>();
        for (String w : words) cnt.merge(w, 1, Integer::sum);
        PriorityQueue<String> heap = new PriorityQueue<>((a, b) -> !cnt.get(a).equals(cnt.get(b)) ? cnt.get(a) - cnt.get(b) : b.compareTo(a));
        for (String w : cnt.keySet()) { heap.add(w); if (heap.size() > k) heap.poll(); }
        String[] out = new String[heap.size()];
        for (int i = out.length - 1; i >= 0; i--) out[i] = heap.poll();
        return out;
    }
}
