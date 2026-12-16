import java.util.*;

class Solution {
    private final Map<Integer, String> typeOf = new HashMap<>();
    private final Map<Integer, Integer> priceOf = new HashMap<>();
    private final Map<String, LinkedHashSet<Integer>> byKey = new HashMap<>();

    public Solution() {
    }

    public void add(int a1, String a2, int a3) {
        typeOf.put(a1, a2);
        priceOf.put(a1, a3);
        place(a1, a2 + " " + a3);
    }

    public int[] get(String a1, int a2) {
        LinkedHashSet<Integer> ids = byKey.get(a1 + " " + a2);
        if (ids == null) return new int[0];
        int[] out = new int[ids.size()];
        int i = 0;
        for (int id : ids) out[i++] = id;
        return out;
    }

    public void modify(int a1, int a2) {
        String type = typeOf.get(a1);
        byKey.get(type + " " + priceOf.get(a1)).remove(a1);
        priceOf.put(a1, a2);
        place(a1, type + " " + a2);
    }

    public void cancel(int a1) {
        byKey.get(typeOf.get(a1) + " " + priceOf.get(a1)).remove(a1);
        typeOf.remove(a1);
        priceOf.remove(a1);
    }

    private void place(int id, String key) {
        byKey.computeIfAbsent(key, k -> new LinkedHashSet<>()).add(id);
    }
}
