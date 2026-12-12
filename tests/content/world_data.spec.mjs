import { expect } from 'chai';
import { NEIGHBORHOODS, ITEMS, QUESTS } from '../src/data/WorldData.js';

describe('World Data Content Tests', () => {
    it('should have exactly six defined neighborhoods', () => {
        const keys = Object.keys(NEIGHBORHOODS);
        expect(keys).to.have.lengthOf(6);
        expect(keys).to.include.members(['BALAT', 'KADIKOY', 'GALATA', 'BEŞİKTAŞ', 'ÜSKÜDAR', 'EYÜP']);
    });

    it('should define essential survival items', () => {
        expect(ITEMS).to.have.property('SIMIT');
        expect(ITEMS).to.have.property('CORBA');
        expect(ITEMS).to.have.property('HEATER');
        expect(ITEMS.SIMIT.category).to.equal('food');
    });

    it('should have valid quest structures', () => {
        const firstQuest = QUESTS.FIRST_STEP;
        expect(firstQuest).to.have.property('title');
        expect(firstQuest.steps).to.have.property('START');
        expect(firstQuest.steps.START.nextSteps).to.contain('DELIVER');
    });

    it('should ensure neighborhood palettes are provided', () => {
        Object.values(NEIGHBORHOODS).forEach(n => {
            expect(n.palette).to.have.all.keys('primary', 'secondary', 'accent');
        });
    });
});
