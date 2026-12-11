import { Test } from '@nestjs/testing';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { anEvent, club } from '../testing/fixtures.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { EventsService } from './events.service.js';
import { createPrismaMock, type PrismaMock } from '../testing/prisma-mock.js';
import { organiser } from '../testing/fixtures.js';

describe('EventsService', () => {
  let service: EventsService;
  let prisma: PrismaMock;

  beforeEach(async () => {
    prisma = createPrismaMock();
    const moduleRef = await Test.createTestingModule({
      providers: [EventsService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(EventsService);
  });

  describe('findAll', () => {
    it('without filters: all events, soonest first', async () => {
      prisma.event.findMany.mockResolvedValue([]);
      await service.findAll();
      expect(prisma.event.findMany).toHaveBeenCalledWith({
        where: { category: undefined },
        orderBy: { startsAt: 'asc' },
      });
    });

    // TODO A3
    it('search looks in the title and the location, ignoring case and spaces around it', async () => {
      prisma.event.findMany.mockResolvedValue([]);
      await service.findAll({ search: '  lab  ' });
      expect(prisma.event.findMany).toHaveBeenCalledWith({
        where: {
          category: undefined,
          OR: [
            { title: { contains: 'lab', mode: 'insensitive' } },
            { location: { contains: 'lab', mode: 'insensitive' } },
          ],
        },
        orderBy: { startsAt: 'asc' },
      });
    });

    it('an empty search is no search', async () => {
      prisma.event.findMany.mockResolvedValue([]);
      await service.findAll({ search: '   ' });
      expect(prisma.event.findMany).toHaveBeenCalledWith({
        where: { category: undefined },
        orderBy: { startsAt: 'asc' },
      });
    });
  });

  // TODO A3
  it('create sets the organiser from the logged-in user', async () => {
    const dto = {
      title: 'Git Workshop',
      category: 'workshop' as const,
      startsAt: '2026-11-04T13:30:00.000Z',
      location: 'Lab 3',
      capacity: 30,
    };
    await service.create(dto, organiser);
    expect(prisma.event.create).toHaveBeenCalledWith({
      data: { ...dto, organiserId: organiser.id },
    });
  });

  describe('update and remove: only the event’s own organiser', () => {
    // TODO A3
    it('the owner may update', async () => {
      prisma.event.findUnique.mockResolvedValue(anEvent());
      await service.update(2, { title: 'New title' }, organiser);
      expect(prisma.event.update).toHaveBeenCalledWith({
        where: { id: 2 },
        data: { title: 'New title' },
      });
    });

    it('another organiser gets 403 and nothing is written', async () => {
      prisma.event.findUnique.mockResolvedValue(anEvent());
      await expect(service.update(2, { title: 'x' }, club)).rejects.toThrow(
        ForbiddenException,
      );
      await expect(service.remove(2, club)).rejects.toThrow(ForbiddenException);
      expect(prisma.event.update).not.toHaveBeenCalled();
      expect(prisma.event.delete).not.toHaveBeenCalled();
    });

    it('a missing event is 404 before any ownership check', async () => {
      prisma.event.findUnique.mockResolvedValue(null);
      await expect(service.remove(99, club)).rejects.toThrow(NotFoundException);
    });

    it('the owner may delete', async () => {
      prisma.event.findUnique.mockResolvedValue(anEvent());
      await service.remove(2, organiser);
      expect(prisma.event.delete).toHaveBeenCalledWith({ where: { id: 2 } });
    });
  });
});
