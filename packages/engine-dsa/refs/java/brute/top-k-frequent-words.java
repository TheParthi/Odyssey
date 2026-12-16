import java.util.*;

class Solution {
    public String[] solve(String[] words, int k) {
        HashMap<String, Integer> freq = new HashMap<>();
        for (String w : words) freq.merge(w, 1, Integer::sum);
        List<String> keys = new ArrayList<>(freq.keySet());
        keys.sort((a, b) -> !freq.get(a).equals(freq.get(b)) ? freq.get(b) - freq.get(a) : a.compareTo(b));
        return keys.subList(0, Math.min(k, keys.size())).toArray(new String[0]);
    }
}
