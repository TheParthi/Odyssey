import java.util.*;

class Solution {
    private final List<Integer> items = new ArrayList<>();
    private final Map<Integer, Integer> where = new HashMap<>();

    public Solution() {
    }

    public boolean insert(int a1) {
        if (where.containsKey(a1)) return false;
        where.put(a1, items.size());
        items.add(a1);
        return true;
    }

    public int random(int a1) {
        int i = (int) ((long) a1 * items.size() / 100);
        return items.get(i);
    }

    public boolean remove(int a1) {
        Integer at = where.get(a1);
        if (at == null) return false;
        int last = items.get(items.size() - 1);
        items.set(at, last);
        where.put(last, at);
        items.remove(items.size() - 1);
        where.remove(a1);
        return true;
    }
}
