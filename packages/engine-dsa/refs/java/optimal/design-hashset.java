import java.util.*;

class MyHashSet {
    private final int size = 5;
    private final List<List<Integer>> buckets = new ArrayList<>();

    MyHashSet() {
        for (int i = 0; i < size; i++) buckets.add(new ArrayList<>());
    }

    void add(int key) {
        List<Integer> b = buckets.get(key % size);
        if (!b.contains(key)) b.add(key);
    }

    void remove(int key) {
        buckets.get(key % size).remove(Integer.valueOf(key));
    }

    boolean contains(int key) {
        return buckets.get(key % size).contains(key);
    }
}

class Solution {
    public boolean[] solve(Op[] ops) {
        MyHashSet set = new MyHashSet();
        List<Boolean> out = new ArrayList<>();
        for (Op op : ops) {
            if (op.op.equals("add")) set.add(op.a1);
            else if (op.op.equals("remove")) set.remove(op.a1);
            else out.add(set.contains(op.a1));
        }
        boolean[] res = new boolean[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
