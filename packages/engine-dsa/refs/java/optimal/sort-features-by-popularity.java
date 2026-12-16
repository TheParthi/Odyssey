import java.util.*;

class Solution {
    public String[] solve(String[] features, String[] responses) {
        Map<String, Integer> pop = new HashMap<>();
        for (String f : features) pop.put(f, 0);
        for (String r : responses) {
            Set<String> seen = new HashSet<>(Arrays.asList(r.split(" ")));
            for (String w : seen) if (pop.containsKey(w)) pop.put(w, pop.get(w) + 1);
        }
        Map<String, Integer> pos = new HashMap<>();
        for (int i = 0; i < features.length; i++) pos.put(features[i], i);
        String[] out = features.clone();
        Arrays.sort(out, (a, b) -> pop.get(b) != pop.get(a).intValue() ? pop.get(b) - pop.get(a) : pos.get(a) - pos.get(b));
        return out;
    }
}
