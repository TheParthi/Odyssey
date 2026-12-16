import java.util.*;

class Solution {
    public String[] solve(String[] list1, String[] list2) {
        Map<String, Integer> pos = new HashMap<>();
        for (int i = 0; i < list1.length; i++) pos.put(list1[i], i);
        int best = Integer.MAX_VALUE;
        List<String> res = new ArrayList<>();
        for (int j = 0; j < list2.length && j <= best; j++) {
            Integer i = pos.get(list2[j]);
            if (i == null) continue;
            int total = i + j;
            if (total < best) { best = total; res.clear(); res.add(list2[j]); }
            else if (total == best) res.add(list2[j]);
        }
        return res.toArray(new String[0]);
    }
}
